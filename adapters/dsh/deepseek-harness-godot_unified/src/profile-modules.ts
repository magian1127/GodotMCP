// DSH 运行时模块的 profile 解析加载(对齐 deepseek-harness-hashline /
// deepseek-harness-zh_pro 的 loadSchemastery 模式,并移植 project-mcp 的多起点兜底):
// 从当前 profile 的模块解析上下文加载 DSH 提供的运行时模块,避免本包显式依赖,
// 同时与主进程拿到同一模块实例。
//
// **解析起点有多个**(见 resolutionBases),不是只有 profile:DSH 0.2.3 的 profile 用
// pnpm hoisted 安装,只装用户显式声明的依赖,`@deepseek-ai/dsh-mcp-client` 与
// `@deepseek-ai/schemastery` 都**不在** profile 的 node_modules(2026-11-28 在
// dsh-v0.2.3-alpha.3 实测)。只锚 profile 会让两者恒为 null:loadMcpClient() 拿不到
// 客户端 → 任何会话都不挂 MCP(静默无工具),loadSchemastery() 拿不到 → 插件 Config
// 退化为 undefined(设置页无 schema)。宿主自己的安装目录与进程入口一定解析得到它们。
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

interface ModuleState {
  cache: unknown
  failed: boolean
}

const schemasteryState: ModuleState = { cache: undefined, failed: false }
const mcpClientState: ModuleState = { cache: undefined, failed: false }

/** 桌面版 Host(Electron RunAsNode)argv 不带 --profile,profile 固定为 desktop
 * (apps/desktop/src/paths.ts);此时不能落回 web 默认,否则 createRequire 会
 * 锚到 web profile,拿不到与桌面运行时(asar 内)同实例的 DSH 模块。 */
export function profileNameFrom(argv: readonly string[], electronVersion: string | undefined): string {
  const flag = argv.indexOf('--profile')
  if (flag !== -1 && flag + 1 < argv.length && !argv[flag + 1].startsWith('-')) {
    return argv[flag + 1]
  }
  if (electronVersion !== undefined) return 'desktop'
  return 'web'
}

export function profileName(): string {
  return profileNameFrom(process.argv, process.versions.electron)
}

export function profileDir(): string {
  const home = process.env.DSH_HOME || join(process.env.USERPROFILE || process.env.HOME || '.', '.dsh')
  return join(home, 'profiles', profileName())
}

/**
 * 运行时模块的解析起点,按优先级排列。
 *
 * 为什么不能只锚 profile:见文件头。三条起点依次兜底,第一个能解析的起点胜出;
 * 解析到的文件 URL 与宿主自己 import 的一致(ESM 缓存同一实例),因此不会出现
 * "两份 mcp-client 抢同一 serverName" 的假冲突。
 *
 * - `DSH_HOME/profiles/<profile>/package.json`:用户显式声明的依赖(第三方插件自身);
 * - `$DSH_INSTALL_DIR/package.json`:桌面版/安装版 Host 的安装目录(启动器可提供);
 * - `process.argv[1]`:进程入口(开发检出 `apps/cli/lib/bin.js`),从它向上一定是
 *   宿主真实的 node_modules。
 */
export function resolutionBases(): string[] {
  const bases: string[] = [join(profileDir(), 'package.json')]
  const installDir = process.env.DSH_INSTALL_DIR
  if (typeof installDir === 'string' && installDir !== '') bases.push(join(installDir, 'package.json'))
  const entry = process.argv[1]
  if (typeof entry === 'string' && entry !== '') bases.push(resolve(entry))
  return [...new Set(bases)]
}

// DSH 0.1.7-rc 的组合批次经模块 hooks 管线并行动态 import 官方插件的 ESM;
// 同步 require(esm)（包括目标包 CJS 入口内部的 require）会撞 Node 的
// 「not yet fully loaded」：管线被当前同步栈阻塞，重试永远等不到加载完成。
// 因此用 require.resolve 系只做解析（不求值、无竞态），并优先取 exports 的
// import 条目做异步 import：整条依赖链都排进同一条管线串行交付，天然无竞态；
// 顶层 await 保证调用方模块求值前就绪。
function profileEntryPath(requireFromBase: NodeRequire, name: string): string {
  const requireEntry: string = requireFromBase.resolve(name)
  try {
    const manifestPath: string = requireFromBase.resolve(`${name}/package.json`)
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      exports?: Record<string, unknown>
      main?: unknown
    }
    const selfExport: unknown = manifest?.exports?.['.']
    const entry = typeof selfExport === 'string'
      ? selfExport
      : typeof selfExport === 'object' && selfExport !== null
        ? (selfExport as { import?: unknown; default?: unknown }).import ?? (selfExport as { default?: unknown }).default
        : undefined
    if (typeof entry === 'string') return resolve(dirname(manifestPath), entry)
    if (typeof manifest?.main === 'string') return resolve(dirname(manifestPath), manifest.main)
  } catch {
    // exports 不可读时退回 require 条目。
  }
  return requireEntry
}

async function importFromProfile(name: string, state: ModuleState): Promise<void> {
  for (const base of resolutionBases()) {
    try {
      const entry = profileEntryPath(createRequire(base), name)
      const mod = (await import(pathToFileURL(entry).href)) as { default?: unknown } | null | undefined
      // DSH 0.2.1-rc.2 实测：`@deepseek-ai/dsh-mcp-client` 没有 default 导出，
      // 聚合面就是整个命名空间（name/inject/Config/apply）——`ctx.plugin()`
      // 需要的正是这个对象。保留 default 优先的写法只为兼容将来可能出现的
      // default 聚合面，取到的成员名不变。
      state.cache = mod !== null && mod !== undefined && mod.default !== undefined ? mod.default : mod
      return
    } catch {
      // 换下一个解析起点。
    }
  }
  state.cache = undefined
}

// 预载失败保持 cache undefined，由 loadFromProfile 的同步兜底兜住。
await importFromProfile('@deepseek-ai/schemastery', schemasteryState)
await importFromProfile('@deepseek-ai/dsh-mcp-client', mcpClientState)

function loadFromProfile(name: string, state: ModuleState): unknown {
  if (state.cache !== undefined) return state.cache
  if (state.failed) return null
  // 同步兜底：仅预载失败后（如脱离 profile 的测试/CLI 环境）首次调用时尝试；
  // 遍历同一组解析起点，全部拒绝才永久标记，避免每次调用都抛错。
  for (const base of resolutionBases()) {
    try {
      const mod = createRequire(base)(name)
      state.cache = mod !== null && mod !== undefined && mod.default !== undefined ? mod.default : mod
      return state.cache
    } catch {
      // 换下一个解析起点。
    }
  }
  state.failed = true
  return null
}

export function loadSchemastery(): unknown {
  return loadFromProfile('@deepseek-ai/schemastery', schemasteryState)
}

/**
 * 从当前 profile（或宿主安装目录/进程入口兜底）解析宿主自带的 MCP 客户端插件
 * （`@deepseek-ai/dsh-mcp-client`）。
 *
 * 返回的是**插件本体**（模块命名空间：name/inject/Config/apply），供
 * `agent.ctx.plugin()` / `ctx.plugin()` 挂载；不是 Config 值。所有解析起点都失败时
 * 返回 null，调用方降级为"不挂载 + 记一条错误日志"——宁可没有工具，也不自建一份连接。
 */
export function loadMcpClient(): unknown {
  return loadFromProfile('@deepseek-ai/dsh-mcp-client', mcpClientState)
}
