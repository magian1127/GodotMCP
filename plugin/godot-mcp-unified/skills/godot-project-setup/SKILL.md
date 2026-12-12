---
name: godot-project-setup
description: 新建 Godot 4 模板项目，核对引擎和本地桥接，安装、更新或重连 Godot MCP Unified，排查插件、工具发现、认证和端口问题。已有工程的游戏设置用 godot-control。
---

语言：中文 | [英文版](SKILL.en.md)

# Godot 项目与 MCP 接入

先区分缺少工具组、编辑器未启动和插件未安装。仅看到 `godot_connect` 时先连接目标。连接后缺少编辑工具时先用 `discover_tools(request=["scene_edit"])`，再查[工具发现与恢复](../godot-control/references/tool-routing.md)。确认插件存在、启用状态和编辑器路径后再决定是否需要安装。只处理用户指定的项目。

## 核对版本与路径

- 对指定可执行文件运行 `--headless --version`。未指定时可用仓库根 `.env` 的 `GODOT_EXECUTABLE`，核对它与目标编辑器的版本是否一致。对照项目特性、C# 的 .NET 编辑器与 `Godot.NET.Sdk`。升级到 4.8 时查[本机文档](../godot-control/references/engine-api.md)和插件 `docs/compatibility.zh-CN.md`。单条版本警告不足以判定连接失败。
- 先解析技能目录的真实路径，再从真实目录向上两级定位插件包。确认 `scripts/install-godot-project.ps1` 与平台对应的 `server-dotnet/publish/<rid>/godot-mcp-shim[.exe]` 存在。安装器默认写项目配置，依赖已发布的程序。
- 检查目标 `addons/godot_mcp_toolkit` 和父目录的链接。对共享真源的 junction 或符号链接保留原样，避免镜像覆盖。普通安装替换前确认有时间戳备份。

## 安装与验证

安装器参数为 `-ProjectPath`、`-GodotExecutable`。已有项目应包含 `project.godot`。仅对新目录或空目录使用 `-Template`，可选 `empty`、`default`、`2d-platformer`、`3d-fps`。保留无关配置。客户端应通过 stdio 启动 shim，由它处理会话和令牌。

安装器的无头检查结束即退出。用运行中的目标编辑器核对 `[MCPServer] listening`、注册路径和认证，再用 `godot_connect(project="<项目绝对路径>")`、`list_instances`、`scene_get_tree` 验证。分别报告配置、连接和当前宿主实际可用的工具。
