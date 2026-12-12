语言：中文 | [英文版](verification.en.md)

# 按改动选择验证

服从目标项目对测试时机、环境和命令的约定。静态小改先核对目标文件和差异，无需默认连接、同步或试玩。只读诊断或仅要求说明时不启动游戏。运行时确认实例与场景，记录变更前后的可比较结果。

## 按语言检查

工作区改动后，如需同步到已连接的编辑器，加载 `editor_ops`，调用 `editor_sync(file_paths=["res://main.gd"])`，替换为实际路径。按[工具分组](tool-routing.md)选择后续检查。

| 对象 | 证据 |
| --- | --- |
| GDScript | `code_intel` 的 `script_check(file_path="res://main.gd")` 由在线编辑器执行，查看 `valid` 和 `diagnostics`。若工具描述仍写“离线”，以实际编辑器连接为准。跨文件问题使用 `lsp_diagnostics(scope="project")` 并核对检查范围。插件自有源码受路径保护，在插件验收项目中加载检查。 |
| C# | 用项目构建命令或 `build_csharp` 的 `editor_build_csharp`。若 `status` 为 `running`，用 `editor_build_csharp_wait` 或 `editor_build_csharp_status` 追踪。核对 `ok` 和输出。`alc.status` 描述热重载，`unchanged` 表示程序集未变，`unknown` 表示缺少观测证据。单凭编译成功无法判定编辑器已加载新程序集。 |
| 场景、资源与配置 | 保存后重新读取节点、属性、绑定或文件。无头保存若在 `Creating Thumbnail` 遇到 `texture_2d_get` 错误，另查保存结果并重新加载场景，分别报告缩略图和文件状态。 |
| 玩法与画面 | 用 godot-playtest 比较输入前后状态。外观检查要查看截图，核对目标视口。`HEADLESS_UNSUPPORTED` 时注明未验证部分，保留可执行的脚本检查和编辑器侧检查。 |

报告相关项目、引擎版本、修改位置、实际执行的检查与观察值。按项目要求延后测试时说明待验项。
