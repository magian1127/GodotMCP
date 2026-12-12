语言：中文 | [英文版](engine-api.en.md)

# 按目标版本查 Godot API

用目标编辑器的 `--headless --version` 核对版本。引擎提供某个 API，不代表 MCP 有对应工具或参数。调用前查当前会话的工具 schema。

## 只查相关类和成员

- 查**签名**时连接目标项目并加载 `code_intel`。用 `classdb_query(mode="search", pattern="Label", instantiable_only=false)` 查类名，或直接用 `classdb_query(mode="info", class_name="Label", sections=["methods"], limit=40)`。也可查 `properties`、`signals`、`constants`。原生类默认不含继承成员，需要时传 `include_inherited=true` 或查父类。若 `has_more` 为真，将 `next_offset` 传给 `offset`。多节同时截断时按节分页。
- 查**行为与平台限制**时先看编辑器内置类参考。批量核对时在空临时目录给目标编辑器传入 `--headless --dump-extension-api-with-docs`，确认生成的 `extension_api.json` 中的 `header`，按 `classes[].name` 和成员名筛选描述，避免整份读入上下文。
- 查 **C# 绑定**时在对应 .NET 版的 `GodotSharp/Api/Debug/` 下查 `GodotSharp.xml` 或 `GodotSharpEditor.xml`。例如 `P:Godot.Label.ResizeFontToFit` 说明行为，`F:Godot.Label.PropertyName.ResizeFontToFit` 给出脚本属性名。

## 4.8.0 相对 4.7.2 的新增选项

兼容旧版时保留旧实现。按最低支持版本编译，避免直接引用旧版无法解析的新类型或常量。

| 任务 | 选用条件与限制 |
| --- | --- |
| 长文本 | `Label` 和 `RichTextLabel` 可启用 `resize_font_to_fit`，设置 `minimum_font_size` 与 `maximum_font_size`。用 `get_rendered_font_size()` 检查实显字号，另查截断。富文本的 `[font_size]` 会按比例缩放。 |
| 主题与富文本 | 用 `Control.play_theme_sound(stream)` 播放界面音效，传入 `AudioStream`。当前 `theme_edit` 不接受 `sound`。用 `RichTextLabel.resource_access_flags` 限制 BBCode 可加载资源的位置。 |
| 输入 | `BaseButton.press()` 对禁用按钮无效，不改变视觉按下状态，也不抢焦点。MCP 的 `click_node` 主动聚焦并直接发信号。验证遮挡和命中用视口 `click`。`InputEventScreenTouch.long_press` 仅支持 Android 和 iOS。 |
| 动画 | `Animation.INTERPOLATION_MAKIMA` 比三次插值过冲小，计算稍贵。角度版 `INTERPOLATION_MAKIMA_ANGLE` 走最短路径并归一化。 |
| 2D 场景绘制 | 扩展通过 `EditorInterface.get_scene_paint_2d()` 取得编辑器的 `ScenePaint2DEditor`。该对象仅在编辑器可用，由编辑器管理，不能自行实例化或释放。 |
| 3D 拖尾 | 用 `Trail3D` 产生移动轨迹，`limit_mode` 选择按时间或长度限制。将 `emitting` 设为真会清除已有轨迹，切换时检查连续性。 |
| 大纹理显存 | 排查流式加载时同时核对 `rendering/textures/streaming/enabled` 和导入产物 `StreamedTexture2D`。在目标渲染器上比较显存和近景清晰度。 |
| 高频射线 | `PhysicsDirectSpaceState2D.intersect_ray_into(query, result)` 可复用 `PhysicsIntersectRayResult2D`。3D 使用对应的 3D 类型。仅在返回真时读取结果。 |
| 编辑器扩展 | `EditorInterface.get_dock_by_name()` 用未翻译的原始标题精确查找，可能返回空。`ResourceLoader.get_resource_type(path)` 查资源类型。筛选内部或平台特定类时用 `ClassDB.is_class_exposed()`，能列出类不保证可实例化。 |
