Language: English | [中文](patterns.md)

# Layouts and components

See the six trees in the [UI skill](../SKILL.en.md). The examples below cover responsive grids, focus and component reuse.

## Inventory grid on resize

Use the usable content width of `Items` after padding and scrollbar space. Read the minimum cell width from the slot template, including its borders. Avoid basing the count on the current grid width, which itself depends on the old column count.

```gdscript
func fit_grid(grid: GridContainer, usable_width: float, slot_width: float) -> void:
    var gap := grid.get_theme_constant("h_separation")
    if usable_width <= 0 or slot_width <= 0 or slot_width + gap <= 0:
        return
    var count := maxi(1, floori((usable_width + gap) / (slot_width + gap)))
    if grid.columns != count:
        grid.columns = count
```

Call after layout and when the visible region or theme changes. Rebuild keyboard and controller links after layout settles. Even the narrowest layout needs room for one column. When it cannot, move the detail panel or adapt the template. For basic `ItemList` rows, store stable IDs in metadata and restore selection by ID after sorting.

## Type and focus

Test viewport resizing, font fallback, the longest translation and font settings. Use `font_size` for `Label` and `normal_font_size` for `RichTextLabel` body text. Check padding, wrapping, clipping and contrast. See [4.8 sizing and rich text](../../godot-control/references/engine-api.en.md). Keep a readable lower bound.

Build focus links after enabled controls are visible and in the tree. Use relative directional paths and check `focus_next` and `focus_previous` separately for Tab order. Recompute on hiding or reusing buttons. Ensure the modal opener can still receive focus.

```gdscript
func set_menu_focus(first: Button, second: Button) -> void:
    first.focus_neighbor_bottom = first.get_path_to(second)
    second.focus_neighbor_top = second.get_path_to(first)
    first.grab_focus()
```

## Reuse subscenes

This C# fragment assumes `_cards` contains only cards, in data order. The matching script for `ChoiceCard : Button` owns internal nodes and exposes `Present`. Reset old selection, hints and disabled state during rebinding. When a project registers templates and callers, use literal scene paths and update registration.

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

In GDScript use `PackedScene.instantiate()` and connect signals once at creation. Build fixed navigation once. Hide reusable panels and `queue_free()` one-off panels. Stop conflicting tweens before starting another transition so an old callback cannot hide a reopened menu. Animate an inner wrapper when the container controls position.
