语言：中文 | [英文版](patterns.en.md)

# 布局与组件示例

六种界面的节点树见 [UI 技能正文](../SKILL.md)。下面给出网格重排、焦点和组件复用的代码示例。

## 背包宽度变化时重排列数

`usable_width` 取 `Items` 内容区扣除内边距与滚动条后的可用宽度。`slot_width` 取格子模板包括边框在内的最小宽度。不要反过来用网格当前宽度计算列数，它本身会受旧列数影响。

```gdscript
func fit_grid(grid: GridContainer, usable_width: float, slot_width: float) -> void:
    var gap := grid.get_theme_constant("h_separation")
    if usable_width <= 0 or slot_width <= 0 or slot_width + gap <= 0:
        return
    var count := maxi(1, floori((usable_width + gap) / (slot_width + gap)))
    if grid.columns != count:
        grid.columns = count
```

在首次排版完成、可见区域或主题变化时调用。等布局更新后重建键盘和手柄邻居。最窄时也要能放下一列，放不下就移走详情栏或换紧凑模板。简单 `ItemList` 列表可用条目元数据保存稳定 ID，排序后按 ID 恢复选择。

## 字号和焦点

检查视口尺寸变化、字体回退、最长译文和字号设置。`Label` 的主题字号为 `font_size`，`RichTextLabel` 正文用 `normal_font_size`。核对内容边距、实际换行、裁切和对比度。4.8 见[自动字号与富文本](../../godot-control/references/engine-api.md)。不要靠无限缩字解决溢出。

在控件入树且可见、启用后建立焦点链。按方向使用相对路径，Tab 顺序另看 `focus_next`、`focus_previous`。隐藏或复用按钮时重算，弹窗关闭后检查原触发项仍可聚焦。

```gdscript
func set_menu_focus(first: Button, second: Button) -> void:
    first.focus_neighbor_bottom = first.get_path_to(second)
    second.focus_neighbor_top = second.get_path_to(first)
    first.grab_focus()
```

## 复用子场景

C# 示例假设 `_cards` 只含卡片，顺序与数据一致。`ChoiceCard : Button` 的同名脚本持有内部节点，公开 `Present`。切换数据时同步清除旧选择、提示和禁用状态。项目若要求登记模板与调用者，使用固定场景路径并同步登记。

```csharp
private static readonly PackedScene CardScene =
    GD.Load<PackedScene>("res://game/scenes/parts/ChoiceCard.tscn");

private void Render(IReadOnlyList<CardData> options)
{
    while (_cards.GetChildCount() < options.Count)
    {
        var card = CardScene.Instantiate<ChoiceCard>();
        card.Pressed += () => OnCardPressed(card.GetIndex());
        _cards.AddChild(card);
    }
    for (int i = 0; i < _cards.GetChildCount(); i++)
    {
        var card = _cards.GetChild<ChoiceCard>(i);
        card.Visible = i < options.Count;
        if (card.Visible) card.Present(options[i]);
    }
}
```

GDScript 项目按同一思路用 `PackedScene.instantiate()`，创建时连接一次信号。固定导航仅构建一次。复用的面板可隐藏，一次性面板可 `queue_free()`。新过渡开始前停止冲突的 Tween，避免旧回调隐藏已重开的界面。容器控制位置时动画作用于内部包装节点。
