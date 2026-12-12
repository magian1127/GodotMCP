---
name: godot-debug
description: Diagnose Godot editor warnings, import or build errors, crashes, broken scenes, debugger failures and runtime regressions. Use for reported problems. Route planned runs to godot-playtest and MCP connectivity to godot-project-setup.
---

Language: English | [中文](SKILL.md)

# Godot diagnostics

Start with available logs, scenes and scripts. Check version, reproduction and expected behavior. Diagnose file-local defects directly. When live state is needed, select the target with `godot_connect(project="<absolute project path>")` and [load groups as needed](../godot-control/references/tool-routing.en.md). Preserve the first relevant diagnostic and stack. Distinguish version advisories, script errors and crashes.

| Symptom | Evidence |
| --- | --- |
| Startup, import or upgrade | Read `log_read(channel="editor")`. Check the source and [target version APIs](../godot-control/references/engine-api.en.md). A warning alone does not establish startup failure. |
| Script or build | [Check by language](../godot-control/references/verification.en.md). `script_check` needs a connected editor and accepts project GDScript only. |
| Runtime failure or failed launch | Read `log_read(channel="runtime")`. Without a live session, check `channel="auto"` and editor logs. Check source, timestamps and cached output before attributing it to this run. |
| Breakpoints | In `debugger` use `debug_inspect(mode="state")` or `mode="breakpoints"`. `debug_set_breakpoint` targets `.gd` in the built-in script editor. Use `debug_continue` only for execution paused here and remove only breakpoints added here. Use a .NET debugger for C#. |

Inspect relevant nodes, properties, signals and resources. For a diagnosis request, explain the evidence. For a fix, address the cause with minimal edits and preserve other work. Recheck the same case under project rules, comparing new logs and state. Use godot-playtest for timing or input regressions. Identify anything unreproduced or unverified.
