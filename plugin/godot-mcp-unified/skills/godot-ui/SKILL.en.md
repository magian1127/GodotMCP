---
name: godot-ui
description: Design or edit Godot Control interfaces, .tscn layouts, themes, readability and controller navigation for menus, HUDs, inventories, dialogue and popups. Prefer direct file edits for static changes. Use godot-debug for faults and godot-playtest for playtests.
---

Language: English | [中文](SKILL.md)

# Godot UI

## Choose the editing method

Follow the user’s request and project conventions. **Prefer direct file edits for static UI work.** Reading this skill does not require connecting to Godot.

- **File edit.** Locate the relevant node in `.tscn` by name and parent path. Check the source of the value, including inherited scenes, `.tres` themes, script assignments or translations when relevant. Patch only that source. For example, to change one label’s existing `theme_override_font_sizes/font_size` from 16 to 18, edit that line in its node block. Preserve unrelated IDs, resource references, signal connections and formatting.
- **Stop after the requested work.** For a local change, review the diff and follow project verification rules. Skip unrelated examples, MCP discovery, editor sync, editor saves and game launches. If the editor is open, that alone does not require a connection.
- **Live state.** Use MCP when requested or when the task needs editor state, UndoRedo or runtime inspection. If there is evidence of unsaved edits to the same scene, protect them before writing. Avoid competing writes and never save a stale editor copy over a file edit.

For a new screen, inspect nearby scenes and the Theme. Identify the player's task, viewport, languages and input devices. Use the closest tree below for structure, then bind data and inputs. Choose the editing method independently.

## Identify who controls layout

| Situation | Implementation |
| --- | --- |
| Full screen, centered or edge-aligned | Under a regular parent, set anchors and `offset_*`. Use `PRESET_FULL_RECT` with zero offsets to fill the viewport. `CanvasLayer` controls draw order. Size the Control beneath it. |
| Children of a container | A `Container` positions and sizes direct child controls. Set lower bounds with `custom_minimum_size`. Use `SIZE_EXPAND_FILL` on `size_flags_horizontal` or `size_flags_vertical` to share remaining space. Use container theme constants for gaps. |
| Text, icons and padding | Reuse fonts, colors and StyleBoxes from the existing `Theme`. Use `MarginContainer` for padding. To fit large art into an icon slot, set a minimum slot size and use `EXPAND_IGNORE_SIZE` and `STRETCH_KEEP_ASPECT_CENTERED` on `TextureRect`. |
| Responsive layouts | Keep the primary action and Back reachable. Wrap or change columns first, then scroll content. Keep confirmation actions outside long scrolling lists. |

## Split scenes and scripts

1. Keep visual structure in small `.tscn` files and explanations in scripts or docs. The parent owns the layout. Build one subscene per repeated slot, card or choice. Avoid constructing repeated UI trees with loops of `new Button()`.
2. Use the project language. C# components have matching script names and typed interfaces. For example, `ChoiceCard : Button` exposes `Present(data)` and a selection event. `%Name` is scoped to the scene owner. Access components through their interfaces. Where required, register templates and their callers together.
3. Build fixed navigation once. Instantiate dynamic rows from `PackedScene`, adding missing instances and hiding extras. Connect once at creation. Clear stale selection, disabled state and hints on rebinding. See [focus and component reuse code](references/patterns.en.md).

# Common UI patterns

Each line is **node type followed by node name**. Localize displayed text. Keep the existing names and paths when editing a screen. `ItemSlot` and `Choice` each illustrate one template instance. Data determines the count. Place the full-screen translucent `Dim` before its panel. Use `MOUSE_FILTER_STOP` to intercept background clicks in modals.

## Main menu

```text
CanvasLayer MainMenu
└── MarginContainer Margins
    └── VBoxContainer Menu
        ├── TextureRect Logo
        ├── Button Start
        ├── Button Continue
        ├── Button Settings
        ├── Button Quit
        └── Label Version
```

Fill the viewport with `Margins`. Center `Menu` horizontally and constrain its width. Give `Logo` a defined height. Without a save, hide or disable `Continue`. Focus the first available button on open. Verify Down from Start skips unavailable items and Up returns. Keep platform-specific actions such as Quit only where appropriate.

## Settings menu

```text
CanvasLayer Settings
├── ColorRect Dim
└── MarginContainer Bounds
    └── PanelContainer Panel
        └── VBoxContainer Content
            ├── Label Title
            ├── TabContainer Tabs
            │   ├── ScrollContainer Video
            │   │   └── VBoxContainer Rows
            │   │       ├── HBoxContainer Resolution
            │   │       │   ├── Label Caption
            │   │       │   └── OptionButton Options
            │   │       └── CheckButton Fullscreen
            │   └── ScrollContainer Audio
            │       └── VBoxContainer Rows
            │           ├── HBoxContainer Master
            │           │   ├── Label Caption
            │           │   └── HSlider Volume
            │           └── HBoxContainer Music
            │               ├── Label Caption
            │               └── HSlider Volume
            └── HBoxContainer Actions
                ├── Button Apply
                └── Button Back
```

Fill the viewport with `Bounds` and apply padding. Expand `Tabs` vertically. Scroll video and audio content independently, keeping `Actions` outside the tabs. Expand `Rows` and sliders horizontally. Stack labels above controls when space runs out. Check tab changes, reopening after Apply and returning via Cancel. Revert previewed values on cancellation.

## HUD

```text
CanvasLayer HUD
└── MarginContainer Margins
    └── VBoxContainer Stack
        ├── HBoxContainer Top
        │   ├── TextureRect HealthIcon
        │   ├── ProgressBar Health
        │   ├── Control Gap
        │   ├── Label Score
        │   ├── TextureRect CoinIcon
        │   └── Label Coins
        ├── Control Spacer
        └── HBoxContainer Bottom
            ├── TextureButton Inventory
            ├── TextureButton Map
            └── TextureButton Pause
```

Fill the viewport with `Margins`. Expand `Gap` horizontally and `Spacer` vertically to push the bottom bar down. Set noninteractive full-screen containers, spacers and decoration to `MOUSE_FILTER_IGNORE` while keeping buttons interactive. Give texture buttons a minimum hit area. Update health against its actual range. Add a visual or textual cue at low values. Test that empty space passes clicks to gameplay and buttons remain clickable.

## Inventory system

```text
CanvasLayer Inventory
├── ColorRect Dim
└── MarginContainer Bounds
    └── PanelContainer Panel
        └── VBoxContainer Content
            ├── Label Title
            ├── HBoxContainer Body
            │   ├── ScrollContainer Items
            │   │   └── GridContainer Slots
            │   │       └── TextureButton ItemSlot
            │   └── PanelContainer Details
            │       └── VBoxContainer Info
            │           ├── TextureRect Icon
            │           ├── Label ItemName
            │           ├── RichTextLabel Description
            │           └── Button Use
            └── Button Close
```

Fill and pad `Bounds`. Expand `Body` vertically and share width between `Items` and `Details`. Disable horizontal scrolling on `Items`, enable vertical scrolling and `follow_focus`. Set a common minimum cell size. After subtracting padding and scrollbar space, compute `columns = max(1, floor((available_width + gap) / (cell_width + gap)))`. Recompute on resize. Move details below the grid or to a separate page on narrow screens.

For example, 416 usable pixels, 80-pixel cells and an 8-pixel gap yield four columns. With 26 items there are seven rows, the last containing only slots 25 and 26. Down into a missing cell can target the nearest valid slot on the last row. Rebuild neighbors after sorting or a column change.

Give `Description` available height and scroll long text inside it. Make details, Use and Close reachable from the grid by controller. In reading mode scroll with direction inputs and return focus to the original slot on Back. Restore selection by item ID after sorting. When empty, clear details, disable Use and keep Close focusable. Navigating to the final cell should scroll it into view.

## Dialogue system

```text
CanvasLayer Dialogue
└── PanelContainer Box
    └── MarginContainer Padding
        └── VBoxContainer Content
            ├── HBoxContainer Speaker
            │   ├── TextureRect Portrait
            │   └── Label Name
            ├── RichTextLabel Text
            └── ScrollContainer Options
                └── VBoxContainer Choices
                    └── Button Choice
```

Use `PRESET_BOTTOM_WIDE` on `Box`. Zero left, right and bottom offsets. Set `offset_top` to the negative target height. Limit portrait height. Share available height between `Text` and `Options`. Scroll long lines inside `RichTextLabel` and choices independently. Enable `Options.follow_focus` and expand `Choices` horizontally. Hide the options region when empty and provide a Continue action as appropriate. During typewriter reveal, let the first confirmation complete the text without also choosing an option.

## Pause menu

```text
CanvasLayer PauseMenu
├── ColorRect Dim
└── CenterContainer Center
    └── PanelContainer Panel
        └── MarginContainer Padding
            └── VBoxContainer Actions
                ├── Label Title
                ├── Button Resume
                ├── Button Settings
                ├── Button MainMenu
                └── Button Quit
```

Fill the viewport with `Dim` and `Center`. If using `SceneTree.paused`, set the menu root to `PROCESS_MODE_WHEN_PAUSED` with children inheriting. The input handler that opens the menu must run in the appropriate state. Save prior pause and focus, then focus `Resume` on opening. Back from Settings should close only Settings and leave gameplay paused. On leaving Pause, restore the prior pause state and focus to a still-valid opener.

A standalone Settings scene shared between the main and pause menus can use `PROCESS_MODE_ALWAYS` on its root. Handle input only while visible and topmost. Hiding the screen alone does not disable script input.

# Common UI script patterns

## Keyboard and controller focus

Attach this GDScript to the main menu root. If it already has a script, merge the function and keep the existing base class. Call it after the menu is visible and its buttons are in the tree. It rebuilds vertical links for visible, enabled, focusable buttons and stops at each end. To keep an existing selection, restore that item in place of the final initial focus call.

```gdscript
extends CanvasLayer

func focus_main_menu() -> void:
    var active: Array[Button] = []
    for child in $Margins/Menu.get_children():
        if child is Button and child.is_visible_in_tree() and not child.disabled:
            if child.focus_mode == Control.FOCUS_ALL:
                active.append(child)
    for i in range(active.size()):
        var button := active[i]
        var above := active[maxi(0, i - 1)]
        var below := active[mini(active.size() - 1, i + 1)]
        button.focus_neighbor_top = button.get_path_to(above)
        button.focus_neighbor_bottom = button.get_path_to(below)
    if not active.is_empty():
        active[0].grab_focus()
```

Define left and right neighbors for rows or grids. Check `focus_next` and `focus_previous` separately for Tab navigation. Restrict background navigation while a modal is open and restore it on close. Distinguish focus from hover, pressed and disabled states.

## Handle Back once per modal

Reuse an existing modal stack. Otherwise let a single coordinator that processes while paused hold close callbacks. Push one callback per opened layer, e.g. `back_actions.append(close_settings)`. Each callback closes its layer and restores focus. Use `close_top_layer()` for both Back buttons and shortcuts. Remove the corresponding entry if another path closes the layer.

```gdscript
extends Node

var back_actions: Array[Callable] = []

func _unhandled_input(event: InputEvent) -> void:
    if not back_actions.is_empty() and event.is_action_pressed("ui_cancel"):
        get_viewport().set_input_as_handled()
        close_top_layer()

func close_top_layer() -> void:
    if back_actions.is_empty():
        return
    var close_top: Callable = back_actions.pop_back()
    if close_top.is_valid():
        close_top.call()
```

Underlying screens should not also poll for Cancel. Cancelling a confirmation closes the dialog without invoking the confirmed action.

## Buttons, confirmations and transitions

- Connect `pressed` once. Check for a scene connection before wiring it from script. When reusing a confirmation dialog, update its content, opener and callback. Take and clear the callback before invoking it on confirmation. Clear it on cancellation.
- Stop old Tweens before starting another transition so a pending fade-out cannot hide a reopened panel. Animate the visual content inside a wrapper when a container controls position.
- Use `font_size` for `Label` and `normal_font_size` for `RichTextLabel` body text. In Godot 4.8 consider `resize_font_to_fit` with font size bounds. Check `get_rendered_font_size()`, wrapping and clipping. Revise layout if text still overflows. See [version differences](../godot-control/references/engine-api.en.md).

# Optional editor work and verification

- **Editing in the live editor.** Connect to the target project using `godot_connect` and load `scene_edit`. After `scene_create` use `scene_open` and verify the active scene. Batch property edits when possible. Only save the intended changes made in the editor via `editor_save_scene` and read back. See the [editor example](references/editor.en.md) and [tool routing](../godot-control/references/tool-routing.en.md).
- **Checking visuals or input.** Use the project's [verification workflow](../godot-control/references/verification.en.md). If the task only needs a screenshot or playtest after a file edit, keep the file change and verify it directly. For godot-playtest, `click_node` triggers callbacks directly. Test obstruction via viewport `click`.
- **Choose relevant checks.** For responsive layout, check the smallest viewport, longest translations and peak numbers. For lists, check first and last items and empty/full transitions. For modals, open and close twice and verify Cancel, focus return and single activation. Distinguish file checks from observed runtime behavior.
