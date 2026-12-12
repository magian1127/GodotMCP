---
name: godot-playtest
description: Play a Godot project or scene through MCP to verify gameplay, input, animation timing, UI interaction, visuals and runtime state. Use for playthroughs, reproducing input sequences, screenshots and before/after comparisons. Use godot-debug to diagnose a reported failure.
---

Language: English | [中文](SKILL.md)

# Godot playtesting

Select the project with `godot_connect(project="<absolute project path>")` and [load](../godot-control/references/tool-routing.en.md) `playtest`. Define the start, inputs and observable outcome. Follow project rules on testing and saves.

1. `game_start(if_running="return", runtime_poll=true)` only probes. Check the scene and state of an existing session and preserve the user's game. To launch, use `game_start(scene_path="main", wait_for_runtime=true)` or a `res://` scene path. The default is `current`. Confirm `runtime_ready` first.
2. Record a baseline with `runtime_inspect_node`, signals or `log_read(channel="runtime")`. For appearance, view the actual image returned by `capture_screenshot(target="runtime")`. See [headless limits](../godot-control/references/verification.en.md).
3. Choose `input_simulate(events=[...])` events by what they can demonstrate. Use `event_type` and `event_data` for each.

| Goal | Method and limits |
| --- | --- |
| Button callback | `click_node` grabs focus and emits `pressed` directly. It cannot establish enabled state, unobstructed hit testing or navigation. |
| Hits, drags, navigation | Use `click` at measured viewport coordinates, or `mouse_button` and `mouse_motion` for drags. Use `key` or `action` to check successive focus changes and activation. Simulated actions cannot validate physical gamepads or [native touch](../godot-control/references/engine-api.en.md). |
| Text | For `send_text` check focus and text changes. For submission pass `submit=true` and verify the outcome. |

For timing, inspect `controlled` and `tree_paused` via `runtime_time_control(action="status")`. Preserve existing freezes. When needed, `freeze`, hold inputs across frames, then use `step` with `frames` or `step_until` with `until` and `max_frames`. Inspect the stopped frame and `report`. A false `predicate_met` means the condition was not reached. Match animation start, speed and playback position across runs. Game steps may differ from animation frame indices.

Even on failure, release inputs held here, `thaw` only control acquired here, and `game_stop` only games started here. Release groups added here when done. Report start, inputs, frame or condition bounds, expected and actual results.
