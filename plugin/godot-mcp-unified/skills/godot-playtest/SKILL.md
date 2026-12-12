---
name: godot-playtest
description: 通过 Godot MCP 运行游戏或指定场景，验证玩法、输入、动画时序、UI 交互、画面及运行时状态。用于试玩、复现操作、截图和前后对比。已知故障的根因排查用 godot-debug。
---

语言：中文 | [英文版](SKILL.en.md)

# Godot 游玩验证

用 `godot_connect(project="<项目绝对路径>")` 选定项目，[加载](../godot-control/references/tool-routing.md) `playtest`。定义起点、输入和可观察的预期。遵循项目对测试时机和存档的约定。

1. `game_start(if_running="return", runtime_poll=true)` 只探测。确认已有会话的场景和状态，保留用户的游戏。需要启动时用 `game_start(scene_path="main", wait_for_runtime=true)`，也可指定 `res://` 场景，默认是 `current`。确认 `runtime_ready` 后再操作。
2. 用 `runtime_inspect_node`、信号或 `log_read(channel="runtime")` 记录基线。检查外观时查看 `capture_screenshot(target="runtime")` 返回的实际图像。无显示环境见[验证边界](../godot-control/references/verification.md)。
3. `input_simulate(events=[...])` 按要证明的行为选事件。每项用 `event_type` 和 `event_data`。

| 目标 | 方法与限制 |
| --- | --- |
| 按钮回调 | `click_node` 会主动聚焦并直接发出 `pressed`，不能证明按钮可用、未被遮挡或能导航到。 |
| 命中、拖拽、导航 | 从实际视口位置发送 `click`，拖拽用 `mouse_button` 和 `mouse_motion`。用 `key` 或 `action` 逐步检查焦点和确认结果。模拟动作不能证明物理手柄或[原生触摸](../godot-control/references/engine-api.md)正常。 |
| 文本 | `send_text` 检查焦点、文本变化。需要提交时传 `submit=true` 并核对提交结果。 |

时序敏感时先查 `runtime_time_control(action="status")` 的 `controlled` 和 `tree_paused`。保留已有冻结。需要时 `freeze`，按住输入跨帧，用 `step` 加 `frames` 或 `step_until` 加 `until`、`max_frames` 推进。检查停止帧、`report` 和条件是否满足，`predicate_met=false` 表示未达条件。比较动画时对齐起点、速率和播放位置。推进的游戏帧数不一定等于动画帧号。

即使失败也要释放本次按住的输入，仅对本次取得的控制执行 `thaw`，只对本次启动的游戏执行 `game_stop`。释放本次新增且不再使用的组。报告起点、输入、帧数或条件上限、预期和观察值。
