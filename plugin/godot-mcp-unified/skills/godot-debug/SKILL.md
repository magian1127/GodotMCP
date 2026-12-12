---
name: godot-debug
description: 诊断 Godot 编辑器警告、导入或编译错误、崩溃、场景损坏、断点故障和运行时回归。用于定位或修复已出现的问题。主动试玩用 godot-playtest，MCP 接入问题用 godot-project-setup。
---

语言：中文 | [英文版](SKILL.en.md)

# Godot 故障诊断

先检查已有日志、场景和脚本，核对版本、复现步骤和预期。可从文件定位的错误直接排查。需要编辑器现场时才用 `godot_connect(project="<项目绝对路径>")` 选择目标，[按需加载工具](../godot-control/references/tool-routing.md)。先保留首条相关诊断和调用栈，区分版本提示、脚本错误和进程崩溃。

| 现象 | 取证 |
| --- | --- |
| 打开工程、导入或升级后异常 | `log_read(channel="editor")`，核对触发源码与[当前版本 API](../godot-control/references/engine-api.md)。警告本身不能证明启动失败。 |
| 脚本或构建失败 | 按[语言选择检查](../godot-control/references/verification.md)。`script_check` 需要在线编辑器，仅支持项目 GDScript。 |
| 游戏异常或未启动 | `log_read(channel="runtime")`，没有运行会话时查 `channel="auto"` 和编辑器日志。核对来源、时间及缓存，别把上次输出当成本次结果。 |
| 断点异常 | `debugger` 组用 `debug_inspect(mode="state")` 或 `mode="breakpoints"`。`debug_set_breakpoint` 适用于内置脚本编辑器的 `.gd`。仅对本次暂停的执行用 `debug_continue`，撤销本次增设的断点。C# 使用 .NET 调试器。 |

检查相关节点、属性、信号及资源。用户只问原因时给出证据。需要修复时按根因做最小修改，保留无关编辑。按项目约定复查同一路径，比较新日志与状态。输入或时序回归用 godot-playtest。说明没能复现或验证的部分。
