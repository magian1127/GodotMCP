Language: English | [中文](verification.md)

# Verification by change

Follow the target project's rules for test timing, environments and commands. For small static edits, check the affected file and diff. Skip MCP, sync and playtesting by default. Keep read-only diagnosis and explanation requests free of game launches. For runtime work verify the instance and scene and record comparable observations.

## Checks by language

When external edits need refreshing in a connected editor, load `editor_ops` and use `editor_sync(file_paths=["res://main.gd"])` with the actual paths. Choose subsequent [tool groups](tool-routing.en.md) by task.

| Target | Evidence |
| --- | --- |
| GDScript | A connected editor runs `script_check(file_path="res://main.gd")` in `code_intel`. Check `valid` and `diagnostics`. The editor is required even if the tool description says “offline”. For cross-file problems use `lsp_diagnostics(scope="project")` and verify coverage. The toolkit protects its own source. Check those scripts in its acceptance project. |
| C# | Use the project's build command or `editor_build_csharp` in `build_csharp`. While `status` is `running`, track via `editor_build_csharp_wait` or `editor_build_csharp_status`. Check `ok` and output. `alc.status` describes hot reload. `unchanged` means the assembly did not change. `unknown` means evidence is missing. A successful compilation alone cannot establish reload. |
| Scenes, resources and settings | After saving, re-read nodes, properties, bindings or files. If a headless save reports `texture_2d_get` during `Creating Thumbnail`, check the save result and reload the scene. Report thumbnail and file status separately. |
| Gameplay and visuals | Use godot-playtest to compare state before and after input. View screenshots at the target viewport. For `HEADLESS_UNSUPPORTED`, specify what remains unverified and retain applicable script and editor checks. |

Report the relevant project, engine version, changes, checks actually performed and observations. Identify tests deferred under project rules.
