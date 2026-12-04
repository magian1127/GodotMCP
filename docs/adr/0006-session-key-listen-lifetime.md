# 0006: 会话键与 listen 流生命期

中文 | [English](0006-session-key-listen-lifetime.en.md)

## 决策

无状态 MCP 不提供应用所需的组与默认目标归属。shim 每次启动生成 UUID，所有请求携带 x-godot-session；daemon 按键存储已连接标志、组与目标。会话键不等于项目路径，也不是权限边界。

Active 表示至少一条流；最后一流关闭进入 Dormant，普通无流请求完成后进入 IdleNoStream。listen 与 connect 都可建合法键；建键与加流在一个临界区。流或在途请求存在时不回收。

## 当前实现策略

默认上限为 1024。常规扫描给未连接的 Dormant 键保留 30 秒交接宽限，未连接的 IdleNoStream 键保留 10 分钟。已调用过 `godot_connect` 的无流键自上次活动起保留 24 小时。三个时长均可通过测试环境变量覆盖，生效值见 `SessionKeyPolicy`。

满表后，新 connect 和新 listen 优先回收未连接的 IdleNoStream 键或已过宽限的未连接 Dormant 键。如果仍需名额，再回收已过宽限的已连接 Dormant 键。每档优先选择最久未活动的键。这样短命 shim 退出后可以腾出名额，同时保留仍通过普通请求工作的已连接 IdleNoStream 会话。被回收的会话再次使用时，需要重新调用 `godot_connect` 并选择所需工具组。

## 取舍与不变式

- 不借协议 session id，也不把键绑定项目：同一会话可跨项目。
- 只靠断流事件清理会泄漏从未有流的键，使用独立 reaper。
- 使用单调时钟，避免墙上时间回跳影响过期。
- 普通请求包含 ping，不能仅给工具方法白名单续期。
- listen 关闭不触发普通请求完成迁移；不绕过 Dormant 宽限。
- 流、在途计数与容量判断由注册表统一管理；无名额返回 SESSION_LIMIT，不挤掉活跃键。

通知由同键所有流投递，带每条流自己的 id。计划中的内部通知泵和重订阅仍未交付；最近 connect/discover 帧重放也不等于完整状态恢复。当前边界与摘要诊断见 [daemon README](../../plugin/godot-mcp-unified/server-dotnet/README.md)。
