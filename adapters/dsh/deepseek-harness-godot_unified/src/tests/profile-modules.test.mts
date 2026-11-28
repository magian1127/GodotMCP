// DSH 运行时模块的多起点解析(0.6.1):profile 不是唯一来源。
//
// 背景(2026-11-28,dsh-v0.2.3-alpha.3 实测):profile 用 pnpm hoisted 安装,只装用户
// 显式声明的依赖,`@deepseek-ai/dsh-mcp-client` 与 `@deepseek-ai/schemastery` 都**不在**
// profile 的 node_modules(只有用户装的插件)。只锚 profile 会让 loadMcpClient() 恒为
// null → 任何会话都不挂 MCP(静默"没有工具"),且只有一条 warn。本测试锁住"profile
// 失败后继续走 DSH_INSTALL_DIR 兜底"这条修复,避免下次又被锚回单一起点。
//
// 隔离:整个用例在临时 DSH_HOME 里跑,profile 故意**不装** mcp-client,安装目录里放桩;
// 必须在 import ../profile-modules.js 之前布置环境(预载在模块求值时发生)。
import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const dshHome = mkdtempSync(join(tmpdir(), 'godot-resolve-home-'))
process.env.DSH_HOME = dshHome
const expectedProfileDir = join(dshHome, 'profiles', 'web')
mkdirSync(expectedProfileDir, { recursive: true })
writeFileSync(join(expectedProfileDir, 'package.json'), JSON.stringify({ name: 'dsh-test-profile', private: true }))

const installDir = mkdtempSync(join(tmpdir(), 'godot-resolve-install-'))
const stubDir = join(installDir, 'node_modules', '@deepseek-ai', 'dsh-mcp-client')
mkdirSync(stubDir, { recursive: true })
writeFileSync(join(stubDir, 'package.json'), JSON.stringify({
  name: '@deepseek-ai/dsh-mcp-client',
  version: '0.0.0-stub',
  main: 'index.js',
}))
writeFileSync(join(stubDir, 'index.js'), "module.exports = { name: 'mcp-client-stub', apply() {} }\n")
process.env.DSH_INSTALL_DIR = installDir

const { loadMcpClient, profileDir, resolutionBases } = await import('../profile-modules.js')

test('resolutionBases:profile 在前,DSH_INSTALL_DIR 次之,起点去重', () => {
  assert.equal(profileDir(), expectedProfileDir, 'profile 目录按 DSH_HOME/--profile 解析')
  const bases = resolutionBases()
  assert.equal(bases[0], join(expectedProfileDir, 'package.json'), '第一起点仍是 profile')
  assert.equal(bases[1], join(installDir, 'package.json'), '第二起点是 DSH_INSTALL_DIR')
  assert.equal(new Set(bases).size, bases.length, '起点不得重复')
})

test('profile 解析不到时,loadMcpClient 走 DSH_INSTALL_DIR 兜底(0.2.3 的真实环境)', () => {
  // profile 里没有 @deepseek-ai/dsh-mcp-client;只锚 profile 的实现这里会得到 null,
  // 现象就是"所有 Godot 会话都没有 mcp__godot__* 工具"。
  const mcpClient = loadMcpClient() as { name?: string } | null | undefined
  assert.notEqual(mcpClient, null, '不得因 profile 缺失就放弃')
  assert.notEqual(mcpClient, undefined, '不得因 profile 缺失就放弃')
  assert.equal((mcpClient as { name?: string }).name, 'mcp-client-stub', '解析到的是安装目录里的模块')
})

test('DSH_INSTALL_DIR 缺席时不再把它列为起点', () => {
  assert.ok(resolutionBases().includes(join(installDir, 'package.json')))
  delete process.env.DSH_INSTALL_DIR
  try {
    assert.ok(!resolutionBases().includes(join(installDir, 'package.json')))
    assert.equal(resolutionBases()[0], join(expectedProfileDir, 'package.json'), 'profile 恒为第一起点')
  } finally {
    process.env.DSH_INSTALL_DIR = installDir
  }
})
