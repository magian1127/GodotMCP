---
name: godot-mcp-extension
description: 为 Godot MCP Unified 创建、更新或验证项目专用 MCP 工具与扩展包，包括 GDScript 和 C# 的注册、发现和参数约束。普通游戏功能用 godot-control。
---

语言：中文 | [英文版](SKILL.en.md)

# Godot MCP 扩展

先查[现有工具组](../godot-control/references/tool-routing.md)和目标版本的[引擎 API](../godot-control/references/engine-api.md)。确认需要新增 MCP 操作后，读目标项目的 `res://addons/godot_mcp_toolkit/docs/extending.zh-CN.md`。也可解析技能目录的真实路径，从上两级的插件包下查 `addons/godot_mcp_toolkit/docs/`。

1. 在项目 `addons/<扩展名>/` 中实现，保持在工具包目录之外。仅当扩展无法接入所需生命周期且任务包含核心改造时，才同步调整插件和服务器契约。
2. GDScript 用 `@tool`、唯一 `class_name`、`extends MCPToolkitExtension` 和 `MCPToolkitExtensionOptions`。C# 用 `[Tool, GlobalClass]`、`partial`、`RefCounted`，类名以 `MCPToolkit` 开头且文件同名，公开 `Register(GodotObject registry, Node server)`，先[构建](../godot-control/references/verification.md)再刷新。
3. 声明全部参数和必填项，如实标注只读、幂等及破坏性行为，未标注按写入处理。遵守[安全边界](../godot-control/references/security.md)，校验每个 `res://` 和 `user://` 路径，封装不可信内容，分页并限制耗时。编辑器修改用 UndoRedo 或 `MCPToolkitSafeSceneOps`。运行时依赖不引用编辑器专用类型。
4. 用 `godot_connect(project="<项目绝对路径>")` 选中目标。`discover_tools(refresh_extensions=true)` 会刷新已连接实例。检查 `extension_refresh.hint`，分组扩展再用 `request` 激活。核对实际工具列表及参数，`notes.write` 对应 `notes_write`。在目标实例验证正常、边界、无效输入与安全用例，回读实际效果。
