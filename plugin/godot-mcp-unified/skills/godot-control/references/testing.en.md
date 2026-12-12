Language: English | [中文](testing.md)

# Writing Godot tests

Read the code and nearby tests first. Follow the project's existing GUT, GdUnit4, SceneTree, .NET or other framework, directory layout, base classes and assertion style.

Patch tests with workspace tools to cover the target behavior, boundaries and failure paths. A regression case should expose the original issue. Follow project rules for the narrowest relevant test command and report actual results. See [verification](verification.en.md) for language checks and editor sync. Use godot-playtest when interaction is required.
