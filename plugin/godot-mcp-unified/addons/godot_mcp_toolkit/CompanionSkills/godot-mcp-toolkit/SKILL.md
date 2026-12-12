---
name: godot-mcp-unified
description: Inspect and edit Godot 4 projects, diagnose GDScript and C# failures, and verify gameplay or UI through Godot MCP Unified.
---

# Godot MCP Unified

Follow user and project instructions. For static changes that can be located in files, prefer a direct patch to the relevant `.tscn`, `.tres` or script and check the diff. Skip connection and sync. Protect any unsaved changes to that scene and avoid saving a stale editor tab over the file edit.

## Connect when MCP is needed

1. Locate `project.godot`. Call `godot_connect(project="<absolute project directory>")` and confirm the path and version with `list_instances()`. Pass `instance` when switching projects. Only `godot_connect` is visible before connection.
2. The nine core tools include the entry point, `discover_tools`, `list_instances`, `list_operations`, `scene_get_tree`, `scene_query`, `node_inspect`, `log_read` and `capture_screenshot`. Inspect the current scene before changing it.
3. Add groups as needed with `discover_tools(request=["scene_edit"], include_schemas=true)`. Passing only `include_schemas=true` lists groups without activation. Check the host’s refreshed tool list for missing schemas. Release only groups you added, e.g. `discover_tools(reset=["scene_edit"])`.

| Task | Group and checks |
|---|---|
| Edit scenes | `scene_edit` handles nodes, layout, scripts and saving. Follow `scene_create` with `scene_open`, confirm the active scene, then `editor_save_scene` after the last change. |
| Refresh files | When the editor needs to pick up external changes, load `editor_ops` and call `editor_sync(file_paths=["res://main.gd"])` with `res://` paths. Success does not guarantee that an open scene reloaded. |
| Check GDScript | `code_intel` requires a connected editor for `script_check(file_path="res://main.gd")`. Inspect `valid` and `diagnostics`. Use `lsp_diagnostics(scope="project")` for cross-file issues and `classdb_query` for engine APIs. |
| Build C# | When the project permits a build, load `build_csharp`, run `editor_build_csharp`, then `editor_build_csharp_wait`. Check `status`, `ok` and `alc.status`. A `running` snapshot is pending. |
| Debug | Read `log_read(channel="editor")` or `log_read(channel="runtime")`. In `debugger` use `debug_inspect(mode="state")` or `mode="breakpoints"`. `debug_set_breakpoint` requires a `.gd` file and the built-in editor. Resume with `debug_continue`. Use the .NET debugger for C#. |
| Test gameplay | `playtest` covers start, stop, input, runtime inspection, time and animation playback. `node_set_property` and `signal_emit` default to the editor. Set `channel="runtime"` for the live game. |
| Configure and author | `project_config`, `signals`, `assets`, `art_fx` (including themes), `world_3d`, `tilemap`, `animation` and `audio`. |
| Manage files | `user_data` for `user://`. `cleanup` for closing scenes and deleting project files. Preview uncertain deletions with `project_delete(path="res://old.tscn", dry_run=true)`. |

## Verify gameplay

- Record any existing run. `game_start(if_running="return", runtime_poll=true)` probes without launching. To start the project use `game_start(scene_path="main", wait_for_runtime=true)`. Omitting `scene_path` runs the current scene. Check `runtime_ready` before input. For `HEADLESS_UNSUPPORTED` report the unverified interaction.
- Compare `runtime_inspect_node(node_path="/root/Main")` at the actual runtime path before and after [`input_simulate`](references/input-events.md). Check logs for errors and `capture_screenshot(target="runtime")` for appearance.
- For timing, check `runtime_time_control(action="status")` first. Respect existing `controlled` sessions. Use `freeze`, then `step` with `frames` or `step_until` with `until` and `max_frames`. Inspect `frames_advanced` and `predicate_met` at the frozen frame. A successful call can exhaust the budget without satisfying the condition.
- Even on failure, release your held inputs, `thaw` only a freeze you initiated and `game_stop` only a run you started. Preserve unrelated edits and report observed results and remaining gaps.

## Recovery and scope

Inspect state before retrying a timed-out write. Keep path guards and confirm the scope of external imports and project settings. `unsafe` requires a daemon started with `GODOT_MCP_UNSAFE=1` and explicit authorization for an operation that dedicated tools cannot express.

After an extension change call `discover_tools(refresh_extensions=true)` and check `extension_refresh.hint`. See [parallel sessions](references/parallel-sessions.md) and [typed values](references/type-wrappers.md) as needed. The installed addon provides `res://addons/godot_mcp_toolkit/docs/multi-instance.md` for connection recovery.
