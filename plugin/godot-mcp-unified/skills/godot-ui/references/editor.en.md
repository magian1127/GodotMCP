Language: English | [中文](editor.md)

# Build a UI in the Godot editor

Use this page only when editing in the live editor via MCP. Skip it for file edits. This example creates a standalone menu with an existing `res://scenes/` folder. Use the host's current [tool names and schemas](../../godot-control/references/tool-routing.en.md). Check the active scene and unsaved changes. Skip creation for an existing menu.

```text
godot_connect(project="<Godot project>", groups=["scene_edit"])
scene_create(file_path="res://scenes/menu.tscn", root_type="CanvasLayer", if_exists="fail")
scene_open(file_path="res://scenes/menu.tscn")
scene_get_tree(max_depth=1)
scene_create_node(class_name="MarginContainer", parent_path=".", node_name="Margins")
control_set_layout(node_path="./Margins", preset="PRESET_FULL_RECT", resize_mode="set_to_anchors")
scene_create_node(class_name="VBoxContainer", parent_path="./Margins", node_name="Menu")
scene_create_node(class_name="Button", parent_path="./Margins/Menu", node_name="Start", properties={"text":"Start"}, unique_name=true)
editor_save_scene()
scene_get_tree(max_depth=3)
```

- `scene_create` only writes the file. Confirm the active scene after opening. When an existing node of the same name and class is `returned`, initial properties, layout and unique name are ignored. Check `properties_failed` and warnings. Update existing nodes with `node_set_property` or its `batch` input and read back.
- `control_set_layout` keeps size by default. To fill the anchor region pass `resize_mode="set_to_anchors"` and optionally add `margins`. Check `final_rect` and the resulting position after container layout. Use `node_groups` for membership.
- Patch scripts with workspace tools and [verify by language](../../godot-control/references/verification.en.md). Once ready, attach to a compatible root with `node_set_script(node_path=".", script_path="res://scenes/menu.gd")`, **save again** and verify the binding.
- Import approved textures and fonts through `asset_import` in `assets`. Supply `dest_path` and exactly one of `source_path` or `base64_data`. Wait for import before referencing.
- In `art_fx` use `theme_edit` with `file_path` and an `edits` array. Each edit has `type_name`, `property_type`, `property` and `value`. Categories are `color`, `constant`, `font`, `font_size`, `icon` and `stylebox`. Set a control's `theme` with `{"type":"Resource","path":"res://themes/ui.tres"}`. Verify the rendered result after inheritance and local overrides.
- Use `capture_screenshot(target="editor")` with optional `node_path` for an editor preview. Use godot-playtest at the target viewport for acceptance. View the actual image and verify interaction results.
