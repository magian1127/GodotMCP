# `input_simulate` events

Activate `playtest` and verify `runtime_ready`. Pass a single event object or a nonempty array in `events`. The default summary gives counts and `last_event`. Use `summary=false` for per-event `results`.

```json
{
  "events": [
    {"event_type":"action","event_data":{"action":"ui_accept","pressed":true}},
    {"event_type":"action","event_data":{"action":"ui_accept","pressed":false}}
  ],
  "summary": false
}
```

| `event_type` | `event_data` | What to verify |
|---|---|---|
| `action` | `action`, `pressed`, optional `strength` | Use a registered Input Map action with matching case. |
| `key` | Numeric `keycode`, `pressed` | Send the integer key value, e.g. `32` for Space. |
| `mouse_button` | `button_index`, `position`, `pressed` | Use `1` for left, `2` for right. Release after a press. |
| `mouse_motion` | `position`, `relative` | Check hover or drag state. |
| `click` | `position`, optional `click_delay_ms` | Press and release through viewport hit testing, 50 ms apart by default. Verify the intended control reacted. |
| `click_node` | `node_path` relative to the current scene | Focuses a Control, toggles a toggle button and emits `pressed` on a BaseButton. Check `pressed_emitted`. This bypasses hit testing. Use `click` to test overlap or blocked input. |
| `send_text` | `text`, optional `node_path` and `submit` | Sends keystrokes to the focused control. `submit=true` appends Enter. Check the actual submission effect. |

Use viewport `position: {x, y}` for UI or `world_position: {x, y}` for world input. The viewport applies its canvas transform without moving the OS pointer. For `send_text` use an absolute runtime path such as `/root/Main/Name`. An invalid target can fall back to existing focus. Inspect `focus_target`, `focus_source`, `text_changed` and `hint`. Secret text is redacted.

For held input, separate press and release with a bounded `runtime_time_control` step. Release held inputs even after a partial batch failure. Event-level `delay_before_ms` and `delay_after_ms` let a running world advance. Godot 4.8 exposes native `InputEventScreenTouch.long_press` on Android and iOS only. The seven event types above cannot inject it. Verify that path on the target device.
