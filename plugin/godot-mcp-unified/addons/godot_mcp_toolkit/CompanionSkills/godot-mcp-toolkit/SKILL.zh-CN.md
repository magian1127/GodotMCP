---
name: godot-mcp-unified
description: 通过 Godot MCP Unified 检查和编辑 Godot 4 项目，诊断 GDScript 与 C# 故障，验证玩法及界面交互。
---

[英文原文](SKILL.md)

# Godot MCP Unified

遵循用户和项目约定。可以从文件定位的静态修改优先直接补丁式编辑 `.tscn`、`.tres` 或脚本，核对差异即可，无需连接或同步。若同一场景有未保存修改，先保护现场。不要让旧标签页覆盖文件改动。

## 需要 MCP 时再连接

1. 定位 `project.godot`，用 `godot_connect(project="<项目绝对目录>")` 连接，再用 `list_instances()` 核对路径和版本。跨项目调用显式传 `instance`。连接前只有 `godot_connect`。
2. 九个核心工具包括入口、`discover_tools`、`list_instances`、`list_operations`、`scene_get_tree`、`scene_query`、`node_inspect`、`log_read` 和 `capture_screenshot`。修改前先检查当前场景。
3. 用 `discover_tools(request=["scene_edit"], include_schemas=true)` 按需激活，单传 `include_schemas=true` 只浏览。参数以最新工具列表为准。仅释放本次加载的组，如 `discover_tools(reset=["scene_edit"])`。

| 任务 | 工具组与检查要点 |
|---|---|
| 编辑场景 | `scene_edit` 管理节点、布局、脚本与保存。`scene_create` 后调用 `scene_open`，核对活动场景，改完用 `editor_save_scene`。 |
| 刷新文件 | 需要编辑器识别外部改动时加载 `editor_ops`，以 `res://` 路径调用 `editor_sync(file_paths=["res://main.gd"])`。同步成功不保证打开的场景已重载。 |
| 检查 GDScript | `code_intel` 的 `script_check(file_path="res://main.gd")` 需连接编辑器。查看 `valid` 和 `diagnostics`。跨文件诊断用 `lsp_diagnostics(scope="project")`，引擎 API 用 `classdb_query`。 |
| 构建 C# | 按项目约定加载 `build_csharp`，先调用 `editor_build_csharp`，再用 `editor_build_csharp_wait` 查看 `status`、`ok` 和 `alc.status`。`running` 表示尚未结束。 |
| 调试 | 读 `log_read(channel="editor")` 或 `log_read(channel="runtime")`。在 `debugger` 组用 `debug_inspect(mode="state")` 或 `mode="breakpoints"`。`debug_set_breakpoint` 仅支持内置编辑器的 `.gd` 文件。用 `debug_continue` 继续执行。C# 用 .NET 调试器。 |
| 测试玩法 | `playtest` 包含启停、输入、运行时检查、时间与动画播放控制。`node_set_property` 和 `signal_emit` 默认作用于编辑器，操作游戏须传 `channel="runtime"`。 |
| 配置与创作 | 按需选择 `project_config`、`signals`、`assets`、`art_fx`（含主题）、`world_3d`、`tilemap`、`animation` 和 `audio`。 |
| 管理文件 | `user_data` 操作 `user://`。`cleanup` 关闭场景或删除项目文件。删除范围不明时先用 `project_delete(path="res://old.tscn", dry_run=true)` 预览。 |

## 验证玩法

- 记录游戏是否已在运行。`game_start(if_running="return", runtime_poll=true)` 只探测。主场景用 `game_start(scene_path="main", wait_for_runtime=true)`，省略 `scene_path` 默认运行当前场景。输入前确认 `runtime_ready`。遇 `HEADLESS_UNSUPPORTED` 标明待验交互。
- 用 `runtime_inspect_node(node_path="/root/Main")` 对比[`input_simulate` 输入](references/input-events.zh-CN.md)前后的读数，路径按实际替换。用日志检查报错，用 `capture_screenshot(target="runtime")` 检查外观。
- 时序先查 `runtime_time_control(action="status")`。已有 `controlled` 会话时保留原状。否则 `freeze` 冻结，再用 `step` 配 `frames` 或 `step_until` 配 `until` 与 `max_frames` 推进。停帧后检查 `frames_advanced` 和 `predicate_met`，达到帧数上限也可能返回成功。
- 即使失败也要释放本次按住的输入。仅用 `thaw` 解除自己发起的冻结，仅用 `game_stop` 停止自己启动的游戏。保留无关修改，说明实测结果与待验项。

## 恢复与操作范围

写入超时先查现状。保留路径保护，核对外部导入和项目设置变更的范围。只有用户明确授权、专用工具无法表达操作且 daemon 以 `GODOT_MCP_UNSAFE=1` 启动时，才能使用 `unsafe`。

修改扩展后用 `discover_tools(refresh_extensions=true)`，查看 `extension_refresh.hint`。按需查阅[并行会话](references/parallel-sessions.zh-CN.md)和[类型包装](references/type-wrappers.zh-CN.md)。连接恢复见项目内的 `res://addons/godot_mcp_toolkit/docs/multi-instance.zh-CN.md`。
