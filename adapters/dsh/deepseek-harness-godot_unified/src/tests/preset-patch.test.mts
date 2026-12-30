// bundle patch 声明守护:DSH 0.1.6+ 起 agent preset 只能由 bundle patch 里的
// `@deepseek-ai/dsh-agent-preset` 声明行注册(legacy 的 $DSH_HOME/.agent-presets/<id>/
// 目录已不再被读取)。此回归测试锁住随包发布的 cordis.patch.yml 形状,防止
// preset 声明行被误删/改 id/丢 skills 解析——该 bug 的表现是"模式选择器里
// 没有 Godot",单测若只断言 host 插件行为无法捕获。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BUNDLE_ROW_ID, PKG } from '../constants.js'

/** 包根(patch 文件与被 resolve 的 package.json 同在包目录)。 */
const PACKAGE_DIR = fileURLToPath(new URL('../..', import.meta.url))
const PATCH_FILE = join(PACKAGE_DIR, 'cordis.patch.yml')
const PRESET_ROW_ID = 'preset-godot'
const GODOT_PRESET_ID = 'godot'

/** 极简行扫描:本测试只需顶层 insert 条目与 preset 的 config 标量,不引入 YAML 依赖。 */
function presetRowText(): string {
  const text = readFileSync(PATCH_FILE, 'utf8')
  const start = text.indexOf(`    - id: ${PRESET_ROW_ID}`)
  assert.notEqual(start, -1, `cordis.patch.yml 缺少 ${PRESET_ROW_ID} 声明行`)
  return text.slice(start)
}

test('bundle patch 声明 dsh-godot 与 preset-godot 两行', () => {
  const text = readFileSync(PATCH_FILE, 'utf8')
  assert.ok(text.includes(`- id: ${BUNDLE_ROW_ID}`), '宿主插件行在场')
  assert.ok(text.includes(`- id: ${PRESET_ROW_ID}`), 'preset 声明行在场')
  assert.ok(text.includes("insert:"), '仍为 insert patch')
})

test('preset 行是 @deepseek-ai/dsh-agent-preset 声明且 id 与插件侧判定一致', () => {
  const row = presetRowText()
  assert.ok(row.includes("name: '@deepseek-ai/dsh-agent-preset'"), '模块名正确')
  assert.match(row, new RegExp(`^\\s+id: ${GODOT_PRESET_ID}\\s*$`, 'm'), 'config.id 为 godot')
  assert.match(row, /^\s+name: Godot\s*$/m, '显示名为 Godot')
  assert.match(row, /^\s+description: .+/m, 'description 非空(选择器副标题)')
})

test('preset plugins 非空且保留 standard 的关键能力行', () => {
  const row = presetRowText()
  for (const required of [
    '@deepseek-ai/dsh-persona',
    '@deepseek-ai/dsh-agent-instructions',
    '@deepseek-ai/dsh-tool-fs',
    '@deepseek-ai/dsh-tool-skill',
    '@deepseek-ai/dsh-skill-filesystem',
    '@deepseek-ai/dsh-tool-subagent',
    '@deepseek-ai/dsh-tool-web',
    '@deepseek-ai/dsh-tool-present',
  ]) {
    assert.ok(row.includes(required), `plugins 含 ${required}`)
  }
  // 发布服务的行必须带 realm,否则第二个 preset 挂载时冲突。
  assert.ok(row.includes('isolate:'), 'isolate realm 在场')
  assert.ok(row.includes('planMode: true'), 'plan mode realm 在场')
  assert.ok(row.includes('- id: progress-updates'), 'progress-updates 行与 0.4.0 shipped standard 一致')
  // 0.4.0 移除了 workflow / Ralph 工具及 workflowEngine 隔离；旧行会让 preset 解析失败。
  const codeRow = row.split('\n').filter(line => !/^\s*#/.test(line)).join('\n')
  assert.ok(!codeRow.includes('workflowEngine'), 'workflowEngine isolate 已随 0.4.0 移除')
  assert.ok(!codeRow.includes('dsh-workflow-ptc'), 'workflow-ptc 行已移除')
  assert.ok(!codeRow.includes('dsh-tool-workflow'), 'tool-workflow 行已移除')
  assert.ok(!codeRow.includes('dsh-tool-ralph'), 'tool-ralph 行已移除')
  assert.ok(!codeRow.includes('delegation:'), 'delegation 分组已展平（0.4.0）')
})

test('persona 行不携带 suffix/模板变量:DSH 0.2.1 起移除 {{cwd}} prompt 变量', () => {
  // 0.2.1 升级指南:persona 模板残留 {{cwd}} 会在请求准入前被严格插值拒绝
  // (报错 "unknown prompt variable {{cwd}} in section deployment:persona-suffix")。
  // 官方 shipped standard 的 persona 行已不带 suffix;目录由 working-directory
  // 服务以用户上下文供给。{{model}} 仍是注册变量,允许保留。只查非注释行:
  // 注释里教学性地提及 {{cwd}} 不是 YAML 值,不得误报。
  const row = presetRowText().split('\n').filter(line => !/^\s*#/.test(line)).join('\n')
  assert.ok(!row.includes('{{cwd}}'), 'patch 值里不得引用已移除的 {{cwd}} 变量')
  assert.ok(!/^ {16}suffix:/m.test(row), 'persona 行不得再声明 suffix(官方 0.2.1 已删)')
})

test('subagent 行不携带已移除的 backgroundMode/enableRunInBackground(DSH 0.2.1)', () => {
  // 0.2.1 升级指南(subagent-activations):tool-subagent 移除 backgroundMode、
  // enableRunInBackground 与模型参数 run_in_background,改为每次委派返回
  // { kind: 'activation', subagentId }、最终答案走父级完成通知。残留这两个键
  // 不会加载失败(Schemastery 不拒绝未知键),只会成为无声无效配置——正因如此
  // 必须靠本测试锁住,否则下次照抄旧 patch 也没人发现。
  const row = presetRowText().split('\n').filter(line => !/^\s*#/.test(line)).join('\n')
  assert.ok(!row.includes('backgroundMode:'), 'subagent 行不得再声明 backgroundMode')
  assert.ok(!row.includes('enableRunInBackground:'), 'subagent 行不得再声明 enableRunInBackground')
})

test('不再声明 DSH 0.2.2 已移除的 list-agents 子路径导出', () => {
  // 0.2.2-rc.1 的 @deepseek-ai/dsh-tool-subagent-control 只导出 "."、"./src/*"、
  // "./package.json"、"./locale/*.json";list_agents 工具已并入主入口。残留
  // '@deepseek-ai/dsh-tool-subagent-control/list-agents' 行会让 preset 的子行解析
  // 失败 → 整个 preset 变 broken → 客户端 presetOptions 只列健康 preset,于是把它
  // 过滤掉;用户看到的现象是"模式选择器里没有 Godot",而不是少一个工具。
  const row = presetRowText().split('\n').filter(line => !/^\s*#/.test(line)).join('\n')
  assert.ok(
    !row.includes('dsh-tool-subagent-control/list-agents'),
    '不得再挂已移除的 ./list-agents 子路径',
  )
  assert.ok(
    row.includes("name: '@deepseek-ai/dsh-tool-subagent-control'"),
    'list_agents 工具由主入口行提供',
  )
})

test('preset 跟随 shipped standard 的 0.2.1 能力行(time-context / tool-schedule)', () => {
  // 本 preset 是 shipped `standard` 的副本 + 本包技能目录,standard 增行后
  // 不跟就会让 Godot 会话少能力(时间上下文、提醒工具)。0.2.1 的 standard
  // 含 time-context 与 tool-schedule,二者都是无 config 的行。
  const row = presetRowText()
  assert.ok(row.includes("name: '@deepseek-ai/dsh-time-context'"), 'time-context 行在场')
  assert.ok(row.includes("name: '@deepseek-ai/dsh-tool-schedule'"), 'tool-schedule 行在场')
  // 官方包名仍在 0.2.1 存在,拆包/改名会让这两行静默失效。
  assert.ok(row.includes('- id: time-context'), 'time-context 行 id 与 standard 一致')
  assert.ok(row.includes('- id: tool-schedule'), 'tool-schedule 行 id 与 standard 一致')
})

test('customSkillDirs 从本包 realpath 解析 skills(不得回退 preset 目录)', () => {
  const row = presetRowText()
  assert.ok(row.includes('customSkillDirs:'), 'skills 目录已挂载')
  // 锚点在包内:从 baseUrl 解析本包 package.json,再取同目录 skills。
  assert.ok(row.includes(`createRequire(baseUrl).resolve('${PKG}/package.json')`), '从本包 realpath 解析')
  assert.ok(row.includes("'skills')"), '取包内 skills 子目录')
  // 禁止回到 legacy preset 目录的相对解析(该目录已不被 DSH 读取)。
  assert.ok(!row.includes("new URL('skills/', baseUrl)"), '不得使用 preset 目录相对解析')
})

test('customSkillDirs 保留 shipped standard 的技能目录(dsh-doc,0.2.3)', () => {
  // preset 用的是自己的 skill-filesystem 行,不是叠加:只写本包目录会把 standard 的
  // 技能集换掉(实测 standard 的 customSkillDirs 指向 @deepseek-ai/dsh-agent-preset
  // 包内 skills,里面是 dsh-doc)。两个目录都必须在场,且本包目录在前。
  const row = presetRowText()
  const own = row.indexOf(`createRequire(baseUrl).resolve('${PKG}/package.json')`)
  const upstream = row.indexOf("resolve('@deepseek-ai/dsh-agent-preset/package.json')")
  assert.notEqual(own, -1, '本包 skills 目录在场')
  assert.notEqual(upstream, -1, 'standard 的 dsh-doc 技能目录在场')
  assert.ok(own < upstream, '本包目录排在 standard 目录之前')
  // bundle patch 的 baseUrl 是**本包目录**:它能自引用本包,但解析不到宿主管线包。
  // 因此 dsh-doc 目录必须从 DSH 安装目录 / 宿主进程入口兜底解析,且整段包 try/catch
  // ——`!!js` 抛错会让整行激活失败、整个 preset 变 broken。
  assert.ok(row.includes('process.env.DSH_INSTALL_DIR'), '宿主安装目录兜底在场')
  assert.ok(row.includes('process.argv[1]'), '宿主进程入口兜底在场')
  assert.ok(/catch\s*\{/.test(row), '兜底解析必须吞掉解析失败')
  assert.ok(!row.includes("createRequire(baseUrl).resolve('@deepseek-ai/dsh-agent-preset/package.json')"),
    '不得再从 bundle baseUrl 解析宿主管线包(会 MODULE_NOT_FOUND 并打挂整个 preset)')
})

test('preset 使用 0.2.3 的 modelSelection/modelDiscovery,不残留旧键(0.6.1)', () => {
  // 0.2.3 的 tool-subagent Config 是 modelSelection / modelDiscovery
  // (packages/subagent/tool-subagent/src/index.ts)。旧键 modelSelectionSettings 被
  // Schemastery 原样保留、不报错,所以残留 = 子代理模型选择彻底失效且无日志。
  const row = presetRowText().split('\n').filter(line => !/^\s*#/.test(line)).join('\n')
  assert.ok(row.includes('modelSelection: true'), 'modelSelection 在场')
  assert.ok(row.includes('modelDiscovery: true'), 'modelDiscovery 在场')
  assert.ok(!row.includes('modelSelectionSettings'), '不得残留已改名的 modelSelectionSettings')
})

test('preset 的 tool-subagent-control 关闭 interrupt(与 standard 一致)', () => {
  // 该 Config 的 interrupt 默认 true(packages/subagent/tool-subagent-control/src/index.ts),
  // 不写会让 Godot 会话比其它模式多暴露 interrupt_agent;standard 显式关掉。
  const lines = presetRowText().split('\n').filter(line => !/^\s*#/.test(line) && line.trim() !== '')
  const start = lines.findIndex(line => line.trim() === '- id: tool-subagent-control')
  assert.notEqual(start, -1, 'tool-subagent-control 行在场')
  const block: string[] = []
  for (const line of lines.slice(start + 1)) {
    if (/^\s*- id: /.test(line)) break
    block.push(line.trim())
  }
  assert.ok(block.includes('interrupt: false'), 'interrupt: false 在场')
})

test('preset 补齐 shipped standard 在 0.2.3 新增的能力行', () => {
  // 逐条对照 packages/bundle/web-app/presets/standard.patch.yml;少了不报错,
  // 只是 Godot 会话比其它模式少工具(静默能力缺口),所以用测试锁住。
  const row = presetRowText()
  for (const required of [
    ["- id: tool-cordis", "name: '@deepseek-ai/dsh-tool-cordis'"],
    ["- id: tool-document", "name: '@deepseek-ai/dsh-tool-document'"],
    ["- id: tool-plugin-manager", "name: '@deepseek-ai/dsh-plugin-manager/tools'"],
    ["- id: tool-plugin-market", "name: '@deepseek-ai/dsh-plugin-market/tools'"],
  ] as const) {
    assert.ok(row.includes(required[0]), `${required[0]} 行 id 在场`)
    assert.ok(row.includes(required[1]), `${required[1]} 模块名在场`)
  }
  // 两行 disabled 表达式必须与 standard 逐字一致:manager 只在有 profileContext 时启用,
  // market 恒关。写错会让工具在错误的部署里出现/消失。
  assert.ok(row.includes(`disabled: !!js "!ctx.get('profileContext')"`), 'tool-plugin-manager 的 profileContext 门禁在场')
  assert.match(row, /- id: tool-plugin-market\n\s+name: .+\n\s+disabled: true/, 'tool-plugin-market 恒禁用')
})

test('preset 声明 order,与 standard 同档(选择器排序稳定)', () => {
  const row = presetRowText()
  assert.match(row, /^\s+order: 1\s*$/m, 'config.order 为 1')
})

test('preset 跟随 DSH 0.4.1 挂载 tool-cua 且不误加 availability: legacy', () => {
  // DSH 0.4.1 (cua-preset-tools) 起原生电脑操作由各 preset 显式挂载 @deepseek-ai/dsh-tool-cua；
  // 本 preset 保持原生逐工具调用模式（对齐 standard.patch.yml），因此暴露 cua_run_code。
  // 同时不得照抄 standard 的 availability: legacy，否则 Godot 模式默认不会显示在选择器中。
  const codeRow = presetRowText().split('\n').filter(line => !/^\s*#/.test(line)).join('\n')
  assert.ok(codeRow.includes('- id: tool-cua'), 'tool-cua 行 id 在场')
  assert.ok(codeRow.includes("name: '@deepseek-ai/dsh-tool-cua'"), 'tool-cua 模块名在场')
  assert.ok(codeRow.includes('exposedTool: cua_run_code'), 'tool-cua 配置 exposedTool: cua_run_code 在场')
  assert.ok(!/^\s+availability:\s*legacy\s*$/m.test(codeRow), '不得声明 availability: legacy 隐藏 Godot 模式')
})
