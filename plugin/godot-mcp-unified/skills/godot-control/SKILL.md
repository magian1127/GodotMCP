---
name: godot-control
description: 通过项目文件或 MCP 检查和修改 Godot 4 场景、节点、脚本、资源和项目设置，实现 2D/3D 玩法。界面创作用 godot-ui，排错用 godot-debug，实玩验证用 godot-playtest。
---

语言：中文 | [英文版](SKILL.en.md)

# Godot 项目编辑

定位目标 `project.godot`，遵循用户要求和项目约定。**能从文件确定改法时，优先用工作区工具直接修改** `.tscn`、`.tres` 或脚本。保留无关改动、ID 和引用，检查差异。纯文件任务无需连接 MCP、启动编辑器、同步或调用编辑器保存。

若同一场景有未保存改动，先保护现场。避免两边同时写入，不要用旧标签页覆盖磁盘修改。`editor_sync` 成功也不能证明已打开的场景已重载。

## 需要操作编辑器时

用户指定 MCP，或任务需要实时状态、编辑器 UndoRedo 或运行时检查时，按需使用以下步骤。仅需验收时直接检查结果，跳过编辑和保存。

1. 用 `godot_connect(project="<项目绝对路径>")` 确认目标和活动场景。多实例显式传 `instance`。工具缺失查[工具分组与连接恢复](references/tool-routing.md)，安装或连接故障用 godot-project-setup。
2. 优先用专用工具，重复操作用批量参数。用 `res://` 路径，核对 `if_exists` 行为和返回的已有对象，只有确需替换才用 `replace`。
3. 在编辑器内用 `scene_edit` 修改。`scene_create` 后用 `scene_open` 打开并核对目标。只在能安全保存本次编辑器改动时调用 `editor_save_scene` 并回读。确需刷新外部变更时再用 `editor_ops` 的 `editor_sync`。
4. 按项目约定做[相应验证](references/verification.md)，区分 GDScript 检查和 C# 构建。仅释放本次加载且后续不用的组。

## 按任务查阅

- 核对引擎 API、版本差异或 4.8 的场景绘制、3D 拖尾、纹理流式加载等功能时查[本机类参考](references/engine-api.md)。新增项目专用 MCP 工具用 godot-mcp-extension。
- 需要[占位纹理或声音](references/placeholder-assets.md)或[编写测试](references/testing.md)时再读对应说明。
- 删除、外部素材、项目设置或任意代码调用前查[安全边界](references/security.md)。专用工具足够时不启用 `unsafe`。
