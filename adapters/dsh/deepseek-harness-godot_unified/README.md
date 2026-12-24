# deepseek-harness-godot_unified

中文 | [English](README.en.md)

把 Godot MCP Unified 接入 DSH。接入层决定哪些会话挂载哪个服务器；连接、协议协商、工具发现、通知和图片投影交给宿主的 `@deepseek-ai/dsh-mcp-client`，本包不自建 MCP 客户端。

## 当前行为

- 默认只有 Godot preset 会话挂载。默认 `transportMode=auto`：daemon 的 2026-07-28 面可用时**直连 `streamable-http`**，每会话不再起转发进程（全机只有 daemon 一个服务，约 85 MB；旧方案每会话多一个 12–13 MB 的 shim）；daemon 不可用或为旧版本时回退 stdio shim。会话键、默认目标与激活组仍各自独立；子代理也各有连接。工具命名为 `mcp__<serverName>__<原生名>`，默认入口 `mcp__godot__godot_connect`。
- 首次只有 godot_connect；调用后提供 9 个核心工具和本会话激活的组。目录共 17 个内置组；工具/schema 来自 server，插件不缓存或硬编码工具表。
- 插件只传会话 cwd，**不再注入项目路径环境变量**。目标由 godot_connect(project/instance) 选择，省略时 daemon 使用本键默认目标、cwd 本层 project.godot、唯一活跃实例。
- paths.json 仅使用全局 serverDist。旧 projects 条目和 godotProjectPath 设置不参与路由；兼容的数据类与 API 结构仍保留。CLI install 仍要求 --project 作项目有效性校验，不会把它持久绑定给会话。
- 挂载在会话创建时发生，不等于已连接到项目。空白会话可切预设；首轮之后 DSH 拒绝换预设。创建最多等 10 秒工具就绪（端点准备最多占 1.2 秒），失败只 warn，failOnStartupError=false。
- 原版模式 injectLegacyMode 使用 **host 上一个共享连接**：所有会话共享它的键、目标和组，不能解释成每会话隔离。直连时它就是 host 上的一条 HTTP 连接，零子进程。
- **daemon 会话键作用域** `sessionKeyScope`：默认 `session`，键由 DSH 会话 id 派生 —— 新会话总是从 1 个工具（godot_connect）起步，会话之间互不影响，同一会话断线重连保留已激活的工具面；`project` 时键由 cwd 派生，同项目会话共享默认目标与激活组，**新会话会继承已展开的工具面**（实测同键新连接首次 listTools 就是 11 个）。
- 宿主默认工具超时 **240000ms**，设置名 toolCallTimeoutMs；shim 默认 210 秒，daemon 长工具单次 wire 默认 180 秒。超时参与挂载身份键，改动会重挂；提示词开关只改文本。
- **宿主运行时模块按三个起点解析**（0.6.1）：当前 profile → `$DSH_INSTALL_DIR` → 宿主进程入口。DSH 0.2.3 的 profile 只装用户插件、不含 `@deepseek-ai/dsh-mcp-client` 等运行时包，旧实现只锚 profile 时会静默不挂载（所有会话都没有工具）。三个起点都失败时插件照常加载并记一条 warn，不挂 MCP。
- Godot 预设与官方 `standard` 同步：包含 `dsh-doc` 技能目录、`modelSelection`/`modelDiscovery`、Cordis/文档/插件管理类工具行（0.6.1 补齐）。

通知与完整恢复取决于双方协议实现。直连使用 daemon 的 2026-07-28 stateless 面与 `subscriptions/listen` 长流（不依赖 shim 的 legacy 通知适配）；回退 stdio 时沿用 shim 的 legacy 通知与重连。TTL=0 不能证明每轮自动重拉。详细行为、恢复和已知限制见 [behavior.md](docs/behavior.md) 与 [daemon README](../../../plugin/godot-mcp-unified/server-dotnet/README.md)。

## 安装与升级

要求 DSH `>=0.4.0-alpha.1 <0.5.0-0`、Node.js `^22.19.0 || >=24.0.0`，以及已安装 toolkit addon 的 Godot 项目。DSH 在安装、profile 启动与 patch 行准入三处按 `engines.dsh` 判定；低于 0.4.0-alpha.1 的版本会拒绝安装或加载本包（每次适配新的 DSH 版本都会同步抬高这个下界）。发布匹配的 daemon 与 shim 到同一目录，再将 serverDist 指向 shim：

```sh
node bin/dsh-godot.mjs install --profile web   --project "<Godot 项目>"   --godot-mcp-root "<GodotMCP 工作区>"   --link "<接入层目录>"

node bin/dsh-godot.mjs install --profile web   --project "<Godot 项目>"   --server-dist "<GodotMCP 工作区>/plugin/godot-mcp-unified/server-dotnet/publish/<rid>/godot-mcp-shim.exe"
```

入口解析顺序：--server-dist > GODOT_MCP_SERVER_DIST > --godot-mcp-root / GODOT_MCP_ROOT。这些仅为 CLI 安装解析；host 使用 paths.json 的 serverDist，再回退 godotServerDist 设置。

升级后删除旧 HTTP 直连条目和手写静态 mcp-client 行。install 会清理历史受管块，保留块外用户配置，并写入 serverDist 与空 projects。历史 godot-http-bridge 脚本不作为本期推荐的入口。--read-only/--unsafe/--rate-limit/端口/--timeout-ms 是不再写入的旧行参数；新宿主超时在插件配置页设置。

桌面 DSH 使用 --profile desktop 时，CLI 跳过 bundle 安装与 patch 行操作，路径文件照常更新。bundle 通过桌面应用的插件管理加载；手工 link 开发安装应在应用未运行时进行，步骤与边界见 [开发说明](docs/development.md)。

## 使用

1. 在插件页填写随包 shim 的 server 入口并保存；server 为空时不挂载，只提供配置提示。
2. 使用 Godot preset 创建会话，打开目标 Godot 编辑器。
3. 调用 godot_connect(project="<Godot 项目绝对路径>")；确认目录已展开，再用 list_instances、scene_get_tree 读取真实实例。
4. 用 discover_tools(request=[组名], include_schemas=true) 激活当前阶段能力，用 reset=[...] 释放。schema 只返回名称时检查激活后的 tools/list，不猜参数。

项目目录下已有 .mcp.json 不等于 DSH 插件已挂载；程序客户端成功也不等于当前模型原生工具列表已更新。使用当前宿主实际提供的重连方式，必要时新建会话。

六个 Godot 技能由 preset 的 dsh-skill-filesystem 行从包内 skills/ 加载；开发目录 skills/ 是指向插件真源的 junction。旧 ~/.dsh/.agent-presets/godot/skills/ 不再使用。改技能源文件无需构建，但已加载会话需确认重新读取；二进制变更需要发布并重连。

## 设置与本地数据

| 设置 | 默认 | 作用 |
| --- | --- | --- |
| injectLegacyMode | false | host 共享连接，关闭时按 Godot 会话挂载 |
| promptGuidance | true | 是否注入工作流提示词 |
| zhPrompt | false | 工作流提示词语言，不改变 server 描述 |
| transportMode | auto | auto = 能直连就直连、否则回退 shim；http = 强制直连（不可用仍回退并 warn）；stdio = 永远走 shim |
| sessionKeyScope | session | session = 每会话独立（新会话 1 个工具）；project = 按项目共享目标与激活组（新会话继承工具面） |
| godotServerDist | 空 | paths.json 无有效 serverDist 时的入口兜底；直连时用它的同目录推导 daemon 可执行文件 |
| toolCallTimeoutMs | 240000 | 毫秒；正数/数字字符串，解析时上限 900000；无效值回默认 |

路径设置 GET/POST /godot-config/api/path-settings 只持久化 serverDist；GET projects 恒为空，POST 忽略 projects。路由仅本机回环和同源可用，405/413/400 对应方法、大小与 JSON 失败。旧项目字段保留兼容形状，不代表仍有项目映射。

配置表单在插件页有两个入口：作为 bundle 安装时在包详情页，只作为依赖 + 一行手写行安装时在该行的配置页；两处是同一份表单（0.6.1 起同时注册 `plugins.bundle.config` 与 `plugins.row.config`）。

CLI 与页面写入 `$DSH_HOME/godot/paths.json`，它是机器本地配置。host 按 mtime 重读；单改磁盘文件不意味着既有挂载已经重建。直连时插件从机器级状态目录（Windows `%APPDATA%/godot-mcp-toolkit`，可用 `GODOT_MCP_DAEMON_STATE_DIR` 覆盖）读取 daemon token，只存在于内存 headers，**不写入配置、日志或会话记录**；用户无需手工配置。端口默认 6590，`GODOT_MCP_DAEMON_PORT` 可覆盖。

## 验证与卸载

```sh
node bin/dsh-godot.mjs status --profile web
dsh --profile web --dump-config
npm run typecheck
npm run build
npm test
npm run verify
node bin/dsh-godot.mjs uninstall --profile web
dsh plugin --profile web remove deepseek-harness-godot_unified
```

status 是安装与注册表诊断，不能代替真实 MCP 调用。通用工具调试界面已迁至 deepseek-harness-project-mcp；本包不提供会话 Tab。prompts 模板不支持，资源由宿主 dsh-mcp-resources 提供，工具注解未映射成 DSH 权限。

维护约束见 [AGENTS.md](AGENTS.md)，验证与历史见 [release.md](docs/release.md)。MIT License。
