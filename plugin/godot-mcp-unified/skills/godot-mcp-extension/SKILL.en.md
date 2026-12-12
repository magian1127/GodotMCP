---
name: godot-mcp-extension
description: Create, update or validate project-specific Godot MCP Unified tools and extension addons in GDScript or C#, including registration, discovery and schema design. Use godot-control for game features.
---

Language: English | [中文](SKILL.md)

# Godot MCP extensions

Check [existing groups](../godot-control/references/tool-routing.en.md) and [engine APIs](../godot-control/references/engine-api.en.md) first. When a new MCP operation is warranted, read the project's `res://addons/godot_mcp_toolkit/docs/extending.md`. Alternatively resolve the real skill folder and go up two levels to the package's `addons/godot_mcp_toolkit/docs/`.

1. Implement under the project's `addons/<extension>/` outside the toolkit. Change both plugin and server contracts only if extension lifecycle hooks are insufficient and core work is in scope.
2. GDScript uses `@tool`, a unique `class_name`, `extends MCPToolkitExtension` and `MCPToolkitExtensionOptions`. For C# use a `[Tool, GlobalClass]` `partial` class extending `RefCounted`. Prefix its name with `MCPToolkit`, match the filename and expose public `Register(GodotObject registry, Node server)`. [Build](../godot-control/references/verification.en.md) before refreshing.
3. Declare all parameters and required fields. Mark read-only, idempotent and destructive behavior accurately. Unmarked operations default to mutations. Follow [safety boundaries](../godot-control/references/security.en.md), guard each `res://` and `user://` path, wrap untrusted content, paginate and bound work. Use UndoRedo or `MCPToolkitSafeSceneOps` for edits. Keep editor-only types out of runtime dependencies.
4. Select the target with `godot_connect(project="<absolute project path>")`. `discover_tools(refresh_extensions=true)` refreshes connected instances. Check `extension_refresh.hint` and activate grouped extensions with `request`. Inspect the published tools and schemas. `notes.write` becomes `notes_write`. Test success, boundaries, invalid inputs and safety on the intended instance and verify effects.
