/**
 * Model-facing Godot workflow text. Transport and tools belong to the host MCP client.
 */
import { toolNamePrefix } from './injection.js'

export function sectionText(serverName: string = 'godot', zh: boolean = false): string {
  const prefix = toolNamePrefix(serverName)
  const discover = `${prefix}discover_tools`
  const connect = `${prefix}godot_connect`
  if (zh) {
    return [
      `Godot 工作流`,
      `- 遵守项目约定，创建或修改任何 UI 前先读 godot-ui。已能定位的静态 .tscn/.tres 直接用文件工具修改，默认无需连接、查组、同步、编辑器保存或启动游戏。缺少 MCP 也可改文件。有冲突先保护未保存的编辑。`,
      `- 仅在需要现场状态、实时编辑或用户指定时用 MCP。首次或仅剩入口时调用 ${connect}，按需用 ${discover}。按目录组名传 request 字符串或数组，activate:false 只浏览，单传 include_schemas:true 不激活。`,
      `- 参数以宿主最新工具列表为准。只返回名称时查激活后的 schema。列表过期检查宿主发现能力，ttlMs=0 不保证刷新。`,
      `- 选用 MCP 后，在编辑器内用 scene_edit 编辑场景，code_intel 检查 GDScript/LSP，editor_ops 刷新文件，playtest 操作游戏。通常同时最多约 5 组，阶段结束用 reset 释放本次新增且不再需要的组。`,
      `- 跨项目传 instance，同一会话顺序切换目标和调用。daemon 重启后核对目标与组，重放未必完整。`,
      `- 编辑器操作按 FIFO 排队，已接受并排队不算失败。超时或中断后先查状态再重试。需验证外观时看截图，无头检查无法证明渲染效果。`,
      `- 现场操作遇到 TARGET_NOT_RUNNING/NO_INSTANCE 时核对目标编辑器，遇到 SESSION_HEADER_MISSING 时检查传输配置。daemon 读取编辑器令牌，插件不分发凭据。`,
      `- 缺工具时核对连接、激活组、版本和宿主刷新。遵守只读限制。unsafe 需 daemon 显式启用且用户已授权。`,
    ].join('\n')
  }
  return [
    `Godot workflow`,
    `- Follow project rules. Read godot-ui before any UI creation or edit. Patch known static .tscn/.tres targets with file tools, even without MCP. By default skip connection, group lookup, sync, editor saves and game launch. Protect conflicting unsaved edits first.`,
    `- Use MCP only for live state, live edits or explicit requests. On first use or reset call ${connect}. Load catalog groups via ${discover} with request as a string or array. activate:false browses. include_schemas:true alone activates nothing.`,
    `- Use the host's latest tool list for schemas, especially after name-only results. Check host discovery for stale lists. ttlMs=0 cannot guarantee refresh.`,
    `- For live editor work, use scene_edit for scenes, code_intel for GDScript/LSP, editor_ops for file refresh and playtest for games. Keep about five groups at most. Use reset to release groups you added when done.`,
    `- Pass instance across projects. Sequence target switches and calls in a session. Recheck targets and groups after daemon restarts as replay may be partial.`,
    `- Editor writes queue in FIFO order. Accepted and queued means pending. Check state before retrying a timeout or disconnect. Use screenshots for visual checks. Headless runs cannot verify rendering.`,
    `- For live work check the target editor on TARGET_NOT_RUNNING/NO_INSTANCE and transport settings on SESSION_HEADER_MISSING. The daemon reads tokens. This adapter never distributes credentials.`,
    `- Check connection, groups, version gates and host refresh for missing tools. Respect read-only limits. Unsafe requires daemon opt-in and user authorization.`,
  ].join('\n')
}

export function notConfiguredSectionText(serverName: string = 'godot', zh: boolean = false): string {
  const prefix = toolNamePrefix(serverName)
  if (zh) {
    return [
      `Godot MCP 尚未连接，入口为空，本会话无 ${prefix}* 工具。`,
      `- 遵守项目约定，创建或修改 UI 前先读 godot-ui。已定位的静态 .tscn/.tres 可直接用文件工具修改，保护未保存的编辑。`,
      `- 仅当需要现场操作或用户指定时，才在插件页配置 shim 路径并核对挂载，必要时新建 Godot 会话。挂载后可用 godot_connect(project) 选择目标。不要臆造调用。`,
    ].join('\n')
  }
  return [
    `Godot MCP is not connected. The entry is empty. No ${prefix}* tools are available.`,
    `- Follow project rules and read godot-ui before UI work. Patch known static .tscn/.tres files directly. Protect unsaved edits.`,
    `- Only for live work or explicit requests, set the shim path on the plugin page and check mounting. Start a new Godot session if needed. Once mounted, select the target with godot_connect(project). Never invent calls.`,
  ].join('\n')
}
