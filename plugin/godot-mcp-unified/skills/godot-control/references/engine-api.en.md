Language: English | [中文](engine-api.md)

# Look up APIs for the target Godot version

Check the target editor with `--headless --version`. Engine APIs and MCP tools have separate interfaces. Check the current session's tool schema before calling a tool.

## Look up only the relevant classes and members

- For **signatures**, connect to the project and load `code_intel`. Find classes with `classdb_query(mode="search", pattern="Label", instantiable_only=false)` or use `classdb_query(mode="info", class_name="Label", sections=["methods"], limit=40)` directly. Other sections are `properties`, `signals` and `constants`. Native classes omit inherited members by default. Set `include_inherited=true` or query the parent. While `has_more` is true, pass `next_offset` as `offset`. Page sections separately if several are truncated.
- For **behavior and platform limits**, start with the editor's built-in class reference. For bulk checks, run the target editor with `--headless --dump-extension-api-with-docs` in an empty temporary directory. In the generated `extension_api.json`, verify the version in `header`. Filter by `classes[].name` and member name before reading descriptions into context.
- For **C# bindings**, search the matching .NET build's `GodotSharp/Api/Debug/` for `GodotSharp.xml` or `GodotSharpEditor.xml`. For example, `P:Godot.Label.ResizeFontToFit` explains behavior and `F:Godot.Label.PropertyName.ResizeFontToFit` gives the script property name.

## New options in 4.8.0 compared with 4.7.2

Keep a fallback for older targets. Compile against the minimum supported version and avoid direct references to types or constants it cannot parse.

| Task | When to use it and what to check |
| --- | --- |
| Long text | On `Label` and `RichTextLabel`, enable `resize_font_to_fit` with `minimum_font_size` and `maximum_font_size`. Verify `get_rendered_font_size()` and check clipping separately. Rich text scales `[font_size]` proportionally. |
| Themes and rich text | Use `Control.play_theme_sound(stream)` with an `AudioStream` for UI sounds. The current `theme_edit` rejects `sound`. Restrict where BBCode can load resources with `RichTextLabel.resource_access_flags`. |
| Input | `BaseButton.press()` ignores disabled buttons and leaves visual state and focus unchanged. MCP `click_node` requests focus and emits the signal directly. Use viewport `click` to test occlusion and hit detection. `InputEventScreenTouch.long_press` works only on Android and iOS. |
| Animation | `Animation.INTERPOLATION_MAKIMA` reduces overshoot compared with cubic interpolation at a small extra cost. `INTERPOLATION_MAKIMA_ANGLE` takes the shortest path and normalizes the result. |
| 2D scene painting | Extensions access the editor's `ScenePaint2DEditor` via `EditorInterface.get_scene_paint_2d()`. This object belongs to the editor. Never instantiate or free it yourself. |
| 3D trails | Use `Trail3D` for movement trails. Choose a time or length limit with `limit_mode`. Setting `emitting` to true clears the existing trail. Check continuity when toggling it. |
| Large texture memory | For streaming issues check both `rendering/textures/streaming/enabled` and the imported `StreamedTexture2D`. Compare VRAM use and close-up detail on the target renderer. |
| Frequent raycasts | `PhysicsDirectSpaceState2D.intersect_ray_into(query, result)` can reuse a `PhysicsIntersectRayResult2D`. Use matching 3D types in 3D. Read the result only on success. |
| Editor extensions | `EditorInterface.get_dock_by_name()` matches the exact untranslated title and may return null. `ResourceLoader.get_resource_type(path)` reports resource type. Filter internal or platform-specific classes with `ClassDB.is_class_exposed()`. A listed class may still be non-instantiable. |
