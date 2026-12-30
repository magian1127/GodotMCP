# Release and validation

[中文](release.md) | English

## Compatibility adaptation: DSH 0.4.1-alpha.1 (version gate + `tool-cua` + `ctx.use()`) (0.6.4)

- `engines.dsh` is now `>=0.4.1-alpha.1 <0.5.0-0` (required because `@deepseek-ai/dsh-tool-cua` is new in 0.4.1 and would mark `preset-godot` broken on 0.4.0).
- **Preset alignment**: adds `tool-cua` (`exposedTool: cua_run_code`) matching shipped 0.4.1 `standard.patch.yml` while staying on native tool calls and intentionally omitting `availability: legacy` so Godot stays visible by default; guarded by `src/tests/preset-patch.test.mts`.
- **Cordis API alignment**: host and agent-scope mounts now prefer `ctx.use()` with `plugin()` fallback, and `src/constants.ts` fallback version is synced.
- Verified: `npm run typecheck` / `npm test` / `npm run verify` and official version-gate positive/negative checks are recorded in workspace `docs/upgrade-dsh-041.md`.

## Compatibility adaptation: DSH 0.4.0-alpha.1 (version gate + preset re-check) (0.6.3)

- `engines.dsh` is now `>=0.4.0-alpha.1 <0.5.0-0`. The old upper bound `<0.4.0-0` skipped the whole bundle at profile startup on 0.4.0-alpha.1.
- **Preset alignment**: the shipped 0.4.0 `standard.patch.yml` adds a `progress-updates` row, drops the `delegation` group / `workflowEngine` isolate and the removed workflow/Ralph tool rows. `preset-godot` now follows: one row added, the subagent tools flattened, removed rows deleted — otherwise a single unresolvable `name` breaks the whole Godot preset.
- Verified: `npm run typecheck` / `npm test` (102 cases) / `npm run verify` green; official `evaluatePluginCompatibility` accepts `0.4.0-alpha.1` and rejects `0.3.0-rc.1` and `0.5.0-alpha.1`; the `dsh --profile web --dump-config` composition check is recorded in the workspace upgrade notes.
- Not performed: runtime acceptance after restarting `dsh web` (Godot mode selector, in-session `mcp__godot__*` tools, config page); the bundle patch is read at host startup.

## Compatibility fix: DSH 0.3.0-rc.1 (version gate + preset re-check) (0.6.2)

- `engines.dsh` is now `>=0.3.0-rc.1 <0.4.0-0`. Version 0.6.1 was skipped whole at profile startup on 0.3.0-rc.1 (`skipping profile bundle`), taking Godot mode, the `mcp__godot__*` tools and the config page with it.
- The shipped `standard.patch.yml` was re-checked row by row: there are no new capability rows, so the preset needs no additions.
- Verified: `npm run typecheck` / `npm test` (102 cases) / `npm run verify` green; the official `evaluatePluginCompatibility` accepts `0.3.0-rc.1` and rejects `0.3.0-alpha.1` and `0.4.0-alpha.1`; `dsh --profile web --dump-config` composes `dsh-godot` and `preset-godot` again.
- npm's first publish is still blocked by the skills materialization item (see the publish blocker section); this release is GitHub-only.

## Current unreleased: direct daemon connection (0.6.0)

This section supersedes old behavior in historical records.

- **New direct transport (default)**: `transportMode=auto` connects over `streamable-http` when the daemon's 2026-07-28 face is available, so no per-session shim process is spawned; `http` forces it, `stdio` keeps the shim. Older daemons, closed ports, or a missing token fall back to stdio automatically.
- **New `src/daemon-endpoint.ts`**: port/state-dir/token resolution, detached bootstrap, `server/discover` 2026-07-28 proof, UUID-v5-shaped session keys, `x-godot-cwd` encoding; every dependency is injectable and tested without a real daemon.
- **New session key scope**: `sessionKeyScope=session` (default, derived from the DSH session id — new sessions start at one tool, reconnects keep the activated face) or `project` (derived from cwd — sessions share target/groups and a new session inherits an expanded face).
- **Concurrency**: `syncAgent` serializes per session id (`syncInFlight`) because endpoint waiting yields; endpoint readiness triggers one `resyncAll`.
- **Timeout remount gap fixed**: identity comes from `mountConfigKey` (stdio/http prefixes differ), so transport switches, token rotation, key-scope changes, and timeout edits all remount.
- **Credential boundary**: the daemon token lives in in-memory headers only; diagnostics log fixed prose and `error.name`, never config or headers.
- **Tests**: new `daemon-endpoint.test.mts` (14 cases), four http cases in `mcp-mount.test.mts`, six direct-path cases in `plugin-smoke.test.mts`; 93 total green.
- Validation: typecheck/test/verify green, plus one live direct mount using the built `lib/index.js` against the local daemon (streamable-http, UUID key, Chinese cwd header, `tools/list` returning `godot_connect`). **Not executed**: GUI Godot-preset tool calls and image attachments inside a running `dsh web`.
- No project environment injection remains in mounts. paths.json uses serverDist with empty projects; CLI --project still validates a project.
- Reproduced gaps in notification recovery, group replacement/replay, resident schemas, debug/eager switches, and in-flight targets remain. The [daemon README](../../../../plugin/godot-mcp-unified/server-dotnet/README.en.md) owns their status. Green existing tests are not complete release acceptance.
- Beyond typecheck/build/test/verify, validate initial entry, automatic list expansion after connect, group changes, restart recovery, and image attachments in real hosts. The five-host/version and mixed-version matrices remain incomplete.

## Compatibility fix: DSH 0.2.3-alpha.3 (runtime module resolution + preset aligned with standard) (0.6.1)

- **Symptom A (feature fully inert)**: after upgrading to `dsh-v0.2.3-alpha.3` no Godot session has `mcp__godot__*` tools or the workflow prompt; the log holds a single resolution warning.
- **Cause A**: `src/profile-modules.ts` resolved `@deepseek-ai/dsh-mcp-client` and `@deepseek-ai/schemastery` from one base, `createRequire(<profile>/package.json)`. DSH 0.2.3 profiles install pnpm-hoisted user dependencies only and contain neither package (measured: both returned `NULL`). A null `loadMcpClient()` takes the designed degradation path, so the failure is silent tool loss rather than an error, and `Config` degraded to `undefined`.
- **Change A**: `resolutionBases()` (profile → `$DSH_INSTALL_DIR` → `process.argv[1]`); the async preload and the sync fallback both walk it and only report null when every base fails, with fixed prose plus a schemastery warning. The resolved file URL matches what the host imports (same ESM instance), so no second mcp-client copy appears.
- **Symptom B (silent loss / capability gaps)**: the preset was a 0.2.1-era copy of `standard`. The 0.2.3 standard renames the subagent keys to `modelSelection`/`modelDiscovery` (Schemastery keeps the old key silently), adds `interrupt: false` to `tool-subagent-control`, adds `tool-cordis`/`tool-document`/`tool-plugin-manager`/`tool-plugin-market`, and points `customSkillDirs` at `@deepseek-ai/dsh-agent-preset/skills` (`dsh-doc`).
- **Change B**: the preset now matches standard row by row (including `order: 1`); `customSkillDirs` keeps this package's directory first and standard's second.
- **Change C**: the config form registers both `plugins.bundle.config` (package name) and `plugins.row.config` (`<package>#dsh-godot`). 0.2.3 split off the row-level slot, so a dependency-plus-hand-written-row install had no configuration entry at all.
- **Validation**: `npm run typecheck` / `npm test` (102 cases) / `npm run verify` green; importing the built `lib/profile-modules.js` yields `mcp-client` and a function (0.6.0 returned `NULL`/`NULL`). **Not executed**: tool visibility in a live host session, GUI form rendering, and the preset mount point's `baseUrl` value for the `!!js` expressions.
- **Accepted risk (standard-style expressions; verify after restart)**: both `customSkillDirs` entries use `!!js ... createRequire(baseUrl).resolve(<package>/package.json)`. `!!js` is evaluated in the Loader's `internal/config` hook, so **a throwing expression fails that row and breaks the whole preset** (Godot disappears from the mode picker) rather than merely dropping a skill directory. Accepted because the second expression is byte-identical to the shipped standard's and the first has shipped since 0.5.0; locally, the profile directory, the package directory, and the patch file all resolve both packages. The preset mount point's `baseUrl` was still not observed live, so the restart check in the Chinese release checklist (item 9) must confirm it. To remove the risk entirely, replace the whole `customSkillDirs` value with one `!!js` expression that try/catches each package and degrades to fewer entries — at the cost of diverging from standard's shape.
- **Deployment prerequisite (outside this package)**: the package must stay in the profile's `dsh.profile.bundles`. As a plain dependency plus a hand-written row, `preset-godot` is never composed (`--dump-config` reports `patch: entry "dsh-godot" not found`) and no code fix can take effect.

## Compatibility fix: DSH 0.2.2-rc.1 (Godot preset vanished from the mode picker)

- **Symptom**: after upgrading to 0.2.2-rc.1 the mode picker offers no Godot for a new session, while the Host still reports the `preset-godot` row as active — so the declaration itself was not lost.
- **Cause**: the preset's `plugins` still listed `@deepseek-ai/dsh-tool-subagent-control/list-agents`. In 0.2.2-rc.1 that package's `exports` shrank to `.`, `./src/*`, `./package.json`, `./locale/*.json`; the `list_agents` tool moved into the main entry and `./list-agents` no longer exists. One unresolvable child row marks the whole preset broken, and the client `presetOptions` lists healthy presets only (a `broken` row shows only on the Agent presets management page), so Godot disappears from the picker rather than one tool disappearing.
- **Change**: the row is removed (`list_agents` comes from the `@deepseek-ai/dsh-tool-subagent-control` main entry); `src/tests/preset-patch.test.mts` now guards against reintroducing the subpath and asserts the main entry stays.
- **Validation**: `npm run typecheck` / `npm test` (94 cases) / `npm run verify` green; `dsh --profile web --dump-config` no longer contains `list-agents` and still contains `preset-godot`. **Not executed**: live GUI acceptance — bundle patches are read at Host startup, so the application must restart (or the bundle reload) before the picker reflects this.
- **Rule**: every preset row `name` must resolve in the current runtime. `--dump-config` only validates composition and never activates plugins, so it cannot catch this class of breakage; after a DSH upgrade, re-check each subpath in the preset against the new `exports`.

## Release procedure

Run the package’s typecheck, build, test, and verify scripts. Inspect npm pack contents: skills/ is a development junction and must be materialized/snapshotted for distribution, while lib/, bin/, client bundle and declared patch must exist. Keep official DSH runtime modules external and honor engines.dsh.

Use CLI status and --dump-config for installation/composition; separate those from real editor calls and GUI behavior. Do not restart a running shared DSH host as a release check.

Since 0.6.1, also verify runtime module resolution against a profile that carries no `@deepseek-ai/*` runtime packages: importing the built `lib/profile-modules.js` must yield a non-null `loadMcpClient()` and a function `loadSchemastery()`. A single-base implementation returns null there.

## Historical records

The [Chinese release archive](release.md) preserves 0.4/0.5 migration details: custom-client retirement, managed-row cleanup, preset declaration migration, workstation-tab extraction, and earlier validation results. Statements about cwd-bound project maps, static environment injection, or legacy preset directories describe those past releases, not the current contract. Current user behavior is maintained in [behavior](behavior.en.md).
