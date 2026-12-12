语言：中文 | [英文版](editor.en.md)

# 在 Godot 编辑器中搭建界面

仅在选择用 MCP 操作编辑器时参考本页。能直接改文件的任务跳过此流程。以下示例新建独立菜单，假设 `res://scenes/` 已存在。用当前宿主的[工具名和参数](../../godot-control/references/tool-routing.md)。已有项目先核对活动场景和未保存改动，编辑已有菜单时跳过创建。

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

- `scene_create` 只写文件。打开后核实活动场景再改节点。同名同类型节点返回 `returned` 时不会重设初始属性、布局或唯一名。检查 `properties_failed` 和警告。已有节点用 `node_set_property` 或 `batch` 修正，再回读实际值。
- `control_set_layout` 默认保留尺寸。要铺满锚点区域时传 `resize_mode="set_to_anchors"`，可叠加 `margins`。核对 `final_rect` 和容器重新布局后的实际位置。用 `node_groups` 管理分组。
- 脚本用工作区工具编辑，按[脚本语言验证](../../godot-control/references/verification.md)。脚本就绪后用 `node_set_script(node_path=".", script_path="res://scenes/menu.gd")` 挂到类型匹配的根节点，**再次保存**并确认绑定。
- 在 `assets` 组用 `asset_import` 导入获准使用的纹理和字体，提供 `dest_path`，在 `source_path` 和 `base64_data` 中只选一个。等待导入再引用。
- 用 `art_fx` 的 `theme_edit` 写 `file_path` 与 `edits` 数组。每项包含 `type_name`、`property_type`、`property`、`value`。类别限 `color`、`constant`、`font`、`font_size`、`icon` 和 `stylebox`。设置控件 `theme` 用 `{"type":"Resource","path":"res://themes/ui.tres"}`。检查继承和局部覆盖后的显示效果。
- 编辑器截图用 `capture_screenshot(target="editor")`，可用 `node_path` 聚焦。实际布局按 godot-playtest 在目标视口验收，查看图片本身并核对交互结果。
