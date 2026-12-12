[英文原文](input-events.md)

# `input_simulate` 事件

激活 `playtest` 并确认 `runtime_ready`。`events` 接受单个事件对象或非空数组。默认摘要包含计数与 `last_event`。逐个核对事件时传 `summary=false`，查看 `results`。

```json
{
  "events": [
    {"event_type":"action","event_data":{"action":"ui_accept","pressed":true}},
    {"event_type":"action","event_data":{"action":"ui_accept","pressed":false}}
  ],
  "summary": false
}
```

| `event_type` | `event_data` | 检查要点 |
|---|---|---|
| `action` | `action`、`pressed`，可选 `strength` | 使用 Input Map 中已注册的动作，注意大小写。 |
| `key` | 数值型 `keycode`、`pressed` | 传整数键值，如空格键为 `32`。 |
| `mouse_button` | `button_index`、`position`、`pressed` | 左键 `1`，右键 `2`。按下后记得释放。 |
| `mouse_motion` | `position`、`relative` | 检查悬停或拖动状态。 |
| `click` | `position`，可选 `click_delay_ms` | 经视口命中测试按下并释放，默认间隔 50 毫秒。确认目标控件确实响应。 |
| `click_node` | 相对当前场景的 `node_path` | 聚焦 Control，切换开关按钮状态，并对 BaseButton 发出 `pressed`。查看 `pressed_emitted`。该事件绕过命中测试，检查遮挡或输入拦截要用 `click`。 |
| `send_text` | `text`，可选 `node_path`、`submit` | 向焦点控件发送按键。`submit=true` 才会追加回车。核对实际提交结果。 |

界面用视口坐标 `position: {x, y}`，世界输入用 `world_position: {x, y}`。视口按画布变换换算坐标，系统指针保持原位。`send_text` 可用 `/root/Main/Name` 等运行时绝对路径。指定路径无效时可能回退到已有焦点，需查看 `focus_target`、`focus_source`、`text_changed` 与 `hint`。密码字段会脱敏。

验证按住动作时，在按下与释放之间用 `runtime_time_control` 推进有限帧。批次中途失败也要释放已按住的输入。事件级 `delay_before_ms`、`delay_after_ms` 期间，运行中的世界仍在变化。Godot 4.8 的原生 `InputEventScreenTouch.long_press` 仅支持 Android 与 iOS。以上七种事件无法注入该触摸事件，需在目标设备上验证。
