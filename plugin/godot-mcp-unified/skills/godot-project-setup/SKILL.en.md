---
name: godot-project-setup
description: Create Godot 4 projects from templates, verify the engine and local bridge, install, update or reconnect Godot MCP Unified, and resolve addon, tool discovery, authentication or port issues. Use godot-control for gameplay settings.
---

Language: English | [中文](SKILL.md)

# Godot projects and MCP setup

Distinguish missing groups, a stopped editor and a missing addon. If only `godot_connect` is visible, connect first. For missing editing tools try `discover_tools(request=["scene_edit"])` and check [discovery and recovery](../godot-control/references/tool-routing.en.md). Check plugin presence, enablement and the editor path before installing. Limit work to requested projects.

## Version and paths

- Probe the requested executable with `--headless --version`. When falling back to `GODOT_EXECUTABLE` in the repository’s `.env`, check it matches the target editor version. Check project features, the .NET editor and `Godot.NET.Sdk` for C#. For 4.8 upgrades consult [local docs](../godot-control/references/engine-api.en.md) and the addon's `docs/compatibility.md`. A version warning alone does not establish a connection failure.
- Resolve the skill directory's real path before going up two levels to the plugin root. Locate `scripts/install-godot-project.ps1` and the platform's `server-dotnet/publish/<rid>/godot-mcp-shim[.exe]`. Default project config generation requires prepublished binaries.
- Check the destination `addons/godot_mcp_toolkit` and its parents for links. Preserve junctions or symlinks to shared sources and avoid mirroring over them. Confirm timestamped backups before replacing a regular installation.

## Install and verify

Pass `-ProjectPath` and `-GodotExecutable`. Existing projects should contain `project.godot`. Use `-Template` only in a new or empty directory with `empty`, `default`, `2d-platformer` or `3d-fps`. Preserve unrelated configuration. The client starts the stdio shim, which handles sessions and tokens.

The headless installation check exits. With a live editor, verify `[MCPServer] listening`, registered project path and authentication. Probe `godot_connect(project="<absolute project path>")`, `list_instances` and `scene_get_tree`. Report configuration, connection and actual tools visible to the current host separately.
