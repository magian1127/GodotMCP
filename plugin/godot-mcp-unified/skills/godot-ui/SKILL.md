---
name: godot-ui
description: 创建或改进 Godot Control 界面、响应式布局、Theme、文字可读性和手柄导航，涵盖菜单、HUD、背包、对话和弹窗。静态修改优先直接编辑 .tscn 等文件。排错用 godot-debug，试玩用 godot-playtest。
---

语言：中文 | [英文版](SKILL.en.md)

# Godot UI

## 先选修改方式

遵循用户要求和项目约定。**静态 UI 修改优先直接改文件。** 阅读本技能无需连接 Godot。

- **改文件。** 用节点名和父路径定位 `.tscn` 中的节点块，按需核对继承场景、`.tres` 主题、脚本赋值或本地化表，只改实际生效的来源。例如把某个标签已有的 `theme_override_font_sizes/font_size` 从 16 调到 18，只改该节点这一行。保留无关 ID、资源引用、信号连接和格式。
- **小改到此即可。** 核对差异，按项目约定验证。无需读完其他示例、连接 MCP、发现工具、同步编辑器、调用编辑器保存或启动游戏。仅仅开着编辑器也无需先连接探查。
- **需要现场状态时。** 用户指定 MCP，或任务依赖编辑器当前状态、UndoRedo、运行时检查时再使用。若已知同一场景有未保存修改，先保护这些改动。避免两边同时写入，尤其不要用编辑器里的旧场景覆盖刚改好的文件。

新建界面时检查相邻场景和已有 Theme，明确玩家操作、目标视口、语言和输入设备。从下方最接近的节点树开始，先搭骨架，再绑定数据和输入。节点树同样适用于直接编写场景文件。

## 搭建前先判断布局由谁控制

| 场景 | 做法 |
| --- | --- |
| 全屏、居中或贴边 | 普通父节点下使用锚点和 `offset_*`。全屏用 `PRESET_FULL_RECT`，四边偏移归零。`CanvasLayer` 管理绘制层级，全屏尺寸设在其下的 Control。 |
| 容器内排版 | `Container` 管理直接子控件的位置和尺寸。用 `custom_minimum_size` 给下限，用 `size_flags_horizontal` 或 `size_flags_vertical` 的 `SIZE_EXPAND_FILL` 分配剩余空间。间距设在容器的主题常量里。 |
| 文字、图标与留白 | 从已有 `Theme` 复用字体、颜色和 StyleBox。`MarginContainer` 负责内外留白。大图放进固定图标位时，`TextureRect` 用 `EXPAND_IGNORE_SIZE`、`STRETCH_KEEP_ASPECT_CENTERED` 并给图标位最小尺寸。 |
| 响应式布局 | 先保证主操作和返回入口可达。容器放不下时，先换行或改列，再让内容区滚动。不要把确认按钮和长列表一起滚出屏幕。 |

## 场景和脚本怎么拆

1. 视觉结构放在小型 `.tscn`，说明放脚本或文档。父场景只保留布局骨架，重复的格子、卡片、选项各做一个子场景。避免用循环 `new Button()` 拼出重复结构。
2. 沿用项目语言。C# 部件使用同名脚本和类型化接口，例如 `ChoiceCard : Button` 提供 `Present(data)` 和选择事件。`%Name` 受场景 owner 限制，父场景通过接口操作部件。项目有场景登记要求时同步登记模板与调用者。
3. 固定导航只建一次。动态列表从 `PackedScene` 实例化，缺时补、多时隐藏。信号只在创建时连接一次，重新绑定时清除旧选中态、禁用态和提示。见[焦点与组件复用代码](references/patterns.md)。

# 常见 UI 模式

树中每行是 **节点类型 节点名**。显示文字走项目本地化。已有界面使用原节点名和路径。`ItemSlot`、`Choice` 只画一个模板实例，实际数量由数据决定。`Dim` 是全屏半透明遮罩，先放遮罩再放面板，模态时用 `MOUSE_FILTER_STOP` 拦截背景点击。

## 主菜单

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

`Margins` 铺满视口。`Menu` 水平居中并限制列宽，给 `Logo` 明确高度。无存档时隐藏或禁用 `Continue`，打开时聚焦首个可用按钮。检查从“新游戏”向下跳过不可用项，再向上能返回。退出等动作仅在目标平台和需求适用时保留。

## 设置菜单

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

`Bounds` 铺满后留边距，`Tabs` 纵向扩展。图像、音频页只滚动各自的内容，`Actions` 固定在页签外。`Rows` 和滑条横向扩展，长标签放不下时改成上下排列。检查切换页签、应用后重开和取消返回。支持预览时，取消应恢复打开前的值。

## HUD（抬头显示）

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

`Margins` 全屏，`Gap` 横向扩展，`Spacer` 纵向扩展，将底栏推到底部。将不接收输入的全屏容器、占位和装饰设为 `MOUSE_FILTER_IGNORE`，保留按钮输入。给贴图按钮明确的最小点击区域。血条按实际范围更新，低血量另用图形或文字提示。检查中间空白能点到游戏，底栏能点到按钮。

## 背包系统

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

`Bounds` 全屏留边，`Body` 纵向扩展，`Items` 和 `Details` 分配横向空间。`Items` 禁用横向滚动、启用纵向滚动与 `follow_focus`。给格子统一最小尺寸。用可用宽度扣除边距和滚动条后计算 `columns = max(1, floor((可用宽度 + 列间距) / (格宽 + 列间距)))`，视口变化时重算。窄屏可把详情改到下方或独立页。

例如净宽 416、格宽 80、列间距 8 时排 4 列。26 个物品占 7 行，最后一行只有第 25、26 格。向下遇到缺格时可落到末行最近的有效格，排序或列数改变后重建邻居。

给 `Description` 分配可用高度，长文在内部滚动。手柄要能从格子进入详情、使用和关闭。阅读详情时用方向键滚动，返回时恢复原格焦点。按物品 ID 恢复排序后的选择，空背包清除详情、禁用使用并让关闭可聚焦。手柄移动到最后一格时，格子应滚入视野。

## 对话系统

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

`Box` 用 `PRESET_BOTTOM_WIDE`，左右和底部偏移设为零，按目标高度设置负的 `offset_top`。给立绘限高。`Text` 与 `Options` 分配可用高度，长台词用 `RichTextLabel` 自带滚动，多选项独立滚动。`Options.follow_focus` 开启，`Choices` 横向扩展。无选项时隐藏选项区，按剧情提供继续操作。逐字显示时一次确认先显示全文，避免同一输入又选中首项。

## 暂停菜单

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

`Dim` 和 `Center` 铺满视口。若通过 `SceneTree.paused` 暂停，菜单根设为 `PROCESS_MODE_WHEN_PAUSED`，子控件继承，打开暂停菜单的输入入口需在相应状态下可处理事件。先保存原暂停状态和焦点，打开后聚焦 `Resume`。从暂停菜单打开设置时，返回一次只关闭设置，游戏仍暂停。退出暂停菜单时恢复原状态和仍有效的触发项焦点。

设置若是同时服务于主菜单与暂停菜单的独立场景，可将设置根设为 `PROCESS_MODE_ALWAYS`，只在显示且位于顶层时响应输入。只隐藏界面不会自动停用脚本输入。

# 常见 UI 脚本模式

## 键盘与手柄焦点

下面的 GDScript 挂在主菜单根节点。若已有脚本，将函数合入原脚本，保留原来的继承关系。菜单显示且按钮已入树后调用。按可见、启用且可聚焦的按钮重建上下方向，首尾停在原位。已有焦点需要保留时，将最后的首次聚焦逻辑改为恢复原项。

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

横向或网格导航同样明确左右邻居。Tab 顺序单独检查 `focus_next`、`focus_previous`。弹窗打开时限制背景导航，关闭时恢复。焦点样式需与悬停、按下、禁用状态区分。

## 弹窗只处理一次返回

如果项目已有弹窗栈就沿用。否则可让一个在暂停时也能处理输入的管理节点维护关闭回调。每次打开一层只压入一个回调，例如 `back_actions.append(close_settings)`。回调负责关闭该层和恢复焦点。返回按钮与快捷键共用 `close_top_layer()`，其他途径关闭时同步移除对应项。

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

底层界面不要再轮询同一个取消动作。确认弹窗取消时只关闭弹窗，不执行确认动作。

## 按钮、确认弹窗与过渡

- 按钮的 `pressed` 连接一次。若已在场景中连线，脚本不要再连。确认弹窗每次打开只更新内容、触发项和回调，确认时先取出并清空回调再执行，取消时直接清空。
- 新过渡开始前停止旧 Tween，避免旧的淡出回调把刚重开的面板隐藏。容器内需要滑入时，动画作用于包装节点内的视觉内容。
- `Label` 主题字号用 `font_size`，`RichTextLabel` 正文用 `normal_font_size`。Godot 4.8 可按需开启 `resize_font_to_fit` 并设字号上下限，检查 `get_rendered_font_size()`、换行和截断。仍放不下就调整布局。见[版本差异](../godot-control/references/engine-api.md)。

# 按需使用编辑器和验收

- **在编辑器内修改时**，用 `godot_connect` 确认项目，加载 `scene_edit`。新建时 `scene_create` 之后用 `scene_open` 打开并核对活动场景。能批量设置的属性一次提交。仅对本次在编辑器里修改且可安全保存的场景调用 `editor_save_scene` 并回读。见[编辑器示例](references/editor.md)和[工具路由](../godot-control/references/tool-routing.md)。
- **需要看画面或测交互时**，按[项目验证约定](../godot-control/references/verification.md)执行。文件已改好，只需截图或试玩时，直接验证，不必再用 MCP 重做修改。用 godot-playtest 时，`click_node` 直接触发回调，遮挡要用视口 `click` 验证。
- **按改动选检查项。** 响应式布局看最小视口、最长译文和最大数值。列表看首尾项与空满切换。弹窗连续开关两次，检查取消只关顶层、返回焦点正确、一次按下只触发一次。说明哪些只核对了文件，哪些实际运行过。
