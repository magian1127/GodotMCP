---
name: godot-control
description: Inspect or edit Godot 4 scenes, nodes, scripts, resources, settings and 2D/3D gameplay in files or via MCP. Use godot-ui for interface work, godot-debug for failures and godot-playtest for playthroughs.
---

Language: English | [中文](SKILL.md)

# Godot project editing

Locate `project.godot` and follow the user's request and project conventions. **Prefer direct workspace edits when the files determine the change.** Patch the relevant `.tscn`, `.tres` or script. Preserve unrelated edits, IDs and references. Check the diff. A file-only task needs no MCP connection, editor launch, sync or editor save.

If the same scene has unsaved editor changes, protect them before writing. Do not mix writers. Never save a stale editor tab over a disk change. `editor_sync` alone cannot prove an open scene was reloaded.

## When using the live editor

Use this path for explicit MCP requests, live state, editor UndoRedo or runtime inspection. For verification alone, inspect the result without replaying the edit.

1. Use `godot_connect(project="<absolute project path>")` and check the active scene. Pass `instance` across projects. See [groups and recovery](references/tool-routing.en.md) for missing tools. Use godot-project-setup for connection or installation issues.
2. Prefer dedicated tools and batch edits. Use `res://` paths. Check `if_exists` and any returned existing object. Choose `replace` only when needed.
3. For editor changes, use `scene_edit`. Follow `scene_create` with `scene_open` and confirm the target. Save intended editor changes with `editor_save_scene` when safe and read back. Refresh external edits with `editor_sync` in `editor_ops` only when needed.
4. Follow project rules for [verification](references/verification.en.md), distinguishing GDScript checks from C# builds. Release only groups added here that are no longer needed.

## As needed

- For API differences and 4.8 features such as scene painting, 3D trails and texture streaming, see [local class reference](references/engine-api.en.md). Use godot-mcp-extension for new project-specific MCP tools.
- Read [placeholder textures and sounds](references/placeholder-assets.en.md) or [writing tests](references/testing.en.md) for those tasks.
- Check [safety boundaries](references/security.en.md) before deletion, external imports, settings changes or arbitrary code. Keep `unsafe` off when a dedicated tool suffices.
