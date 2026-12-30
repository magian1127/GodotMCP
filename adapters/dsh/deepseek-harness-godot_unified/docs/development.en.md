# Development

[中文](development.md) | English

## Ownership and modules

This is a regular directory in the GodotMCP repository, sharing Git history. Only skills/ is a junction to `plugin/godot-mcp-unified/skills`. This adapter implements neither the bridge nor an MCP client; daemon facts belong upstream, host integration facts here.

| File/directory | Responsibility |
| --- | --- |
| src/index.ts | Per-session/shared mounting, transport selection, endpoint cache, prompt and route composition |
| src/daemon-endpoint.ts | Daemon port/state-dir/token resolution, detached bootstrap, 2026 face probe, session-key derivation, cwd header encoding |
| src/mcp-mount.ts | Shim/historical JS launch plans, stdio and streamable-http Configs, identity key, errorName |
| src/injection.ts | Settings, preset/injection decisions, prefixes, transport/key-scope enums |
| src/section-text.ts | Bilingual workflow prose, no tool table |
| src/profile-modules.ts | Resolve schemastery and the official client through multiple bases (profile → `$DSH_INSTALL_DIR` → process entry) |
| src/path-store.ts | paths.json persistence/mtime reload; compatible project shapes |
| src/path-settings-route.ts | serverDist API; ignored project input |
| src/client/ | Config form and same-origin fetch |
| src/bin/cli/ | Install/uninstall/status, validation, read-only probes |
| src/bin/patch-row.mts | Managed-block cleanup, atomic writes/lock |
| src/tests/ | node:test regressions |
| cordis.patch.yml | dsh-godot and preset-godot declarations |
| skills/ | Six skills linked to source |

lib/, bin/, .tsbuild/ are ignored outputs. Build runs host, CLI, tests, client. tsc does not clean obsolete output: after deleting/renaming sources, verify these output paths belong to this package before recycling/rebuilding them.

## Mounting and ownership

- Mount at agent.ctx for session visibility. Subagents inherit the preset version rather than parent Agent scope, so each gets its own connection (HTTP on the direct path, shim on stdio).
- A static client row in the preset mounts eagerly at profile load and cannot carry session cwd. Default mounting happens on Godot session creation or blank-session preset selection.
- injectLegacyMode deliberately shares one host connection and prompt, including target/groups; it is unrelated to protocol legacy. On the direct path it is a single host HTTP connection.
- Bookkeep by session ID, unmount by entry identity; repeated creation with different objects must remain idempotent. `syncAgent` serializes per session id (`syncInFlight`) because waiting for the endpoint yields, and two concurrent calls would each mount once.
- Read serverDist from PathStore, falling back to settings; compatible projectPath is always empty. Use agent.session.header.cwd, or process.cwd() in shared mode.
- **Transport selection**: `auto`/`http` read the endpoint cache in `syncAgent`, wait at most 1.2s (`waitEndpointFor`), then fall back to stdio. `prepareDaemonEndpoint` runs in the background via `resyncAll → ensureEndpoint`: probe port → detach the daemon from the serverDist directory when absent → read the machine token → verify 2026-07-28 with `server/discover`. Failures cache for 30s; `endpointNotifiedFor` triggers one remount on success.
- `mountConfigKey` is the single identity: the stdio branch covers entry/args/env/cwd/timeout, the http branch covers url/headers/timeout, and prefixes differ. **Transport switches, token rotation, key-scope changes, and timeout edits all remount** (the earlier timeout-only gap is fixed).
- Session keys: `sessionKeyFor` derives a UUID-v5-shaped key from `session:<id>` or `project:<normalized cwd>` (`deriveSessionKey`). Determinism keeps the same key across reconnects; with session scope, a session that expanded 11 tools does not leak that face into a new session (measured).
- Two Config shapes: stdio command/args/env:{}/optional cwd; http url + headers (authorization / x-godot-session / x-godot-cwd / x-godot-shim-version). Both carry toolCallTimeoutMs (240000) and failOnStartupError:false.
- Catch all session-creation failures and warn. READY_GRACE_MS is ten seconds; background connection completion still depends on host discovery.
- Test seam: a host-provided `godotDaemonEndpointProvider` service replaces the real probe (undefined = unavailable). Production has no such service. plugin-smoke defaults to `transportMode=stdio` so tests never depend on the local daemon/token.

Profile modules use require.resolve, exports import entry, TLA preloading. Avoid synchronous require(esm) during incomplete host hooks. Do not add official modules as dependencies/peerDependencies. Validate with official Config before mounting; log error.name without configuration or exception messages.

**Resolution has three bases, not just the profile** (`resolutionBases`, 0.6.1): profile → `$DSH_INSTALL_DIR` → `process.argv[1]`; the first base that resolves wins, and both the async preload and the sync fallback walk them. DSH 0.2.3 profiles install pnpm-hoisted user dependencies only; measured here, `@deepseek-ai/dsh-mcp-client` and `@deepseek-ai/schemastery` are absent, so anchoring the profile alone kept `loadMcpClient()` at null (every session silently tool-less) and degraded `Config` to undefined. The resolved file URL matches what the host imports (same ESM instance), so two mcp-client copies cannot contend for one `serverName`. `src/tests/profile-modules.test.mts` guards this with a temporary profile (deliberately without the client) plus a temporary install dir.

## Routes and client

Register GET/POST together because webServer routes by path, then branch on method. GET returns serverDist with empty project fields; POST persists serverDist and clears projects. PathStore, routes, compatible types remain: mapping is retired, not every source file deleted.

Use loopback peer, Host, Origin, sec-fetch-site checks; responses 405/413/400/fixed 500; body limit 8MiB. Inject webServer, returning undefined when absent. Teardown is reversible through ctx.effect. A getter supplies current fallback serverDist rather than a mount-time snapshot.

Client output is classic lib/client.js. Source uses React.createElement with host-provided React; tsdown excludes react. Fiber exports.inject contains slots/locale/configForms; package-level dsh.client.inject is separate and empty. Config registration callbacks return disposers to prevent HMR/epoch leaks. POST only on Save; expose read errors in the form.

The config form registers into **two** keyed slots sharing one `ConfigPage` and `configForms.get('dsh-godot')`: `plugins.bundle.config` (keyed by package name; 0.2.3 passes `view:'page'` only) and `plugins.row.config` (keyed `<package>#<row id>`, the row-level entry added in 0.2.3). With only the bundle slot, a package installed as a plain dependency plus a hand-written row has no bundle detail page and therefore no configuration entry at all. `verify-build.mjs` asserts both slots in the built bundle.

## CLI and preset

Install still validates --project, writes serverDist/projects:[], cleans old managed rows, and writes no new mcp-client row. Desktop skips bundle/patch operations. Status may display historical projects for diagnosis; this is not active host routing.

Managed-block external content is read-only. Comment-only leftovers become valid []; use same-directory locks and tmp+rename. Host/CLI constants have alignment tests. Avoid shell:true; reject unsafe-to-forward special arguments. Follow the installed CLI’s profile-argument placement.

The bundle declares @deepseek-ai/dsh-agent-preset; legacy .agent-presets is ignored. Resolve customSkillDirs from package realpath. Preserve DSH 0.2.1 adaptations:

- engines.dsh independently determines compatibility including prereleases; the lower bound 0.4.1-alpha.1 is positive. Every adaptation to a newer DSH raises that bound in the same delivery (install, bundle load, row admission and the plugin market all read this single field; npm, GitHub, tarball, `link:` and hand-written patch rows are covered); the upper bound is `<0.5.0-0` because `<0.5.0` would admit `0.5.0-alpha.1`. Use `0.4.0-alpha.1` as the negative sample, never the lower bound itself.
- No persona suffix; cwd comes from working-directory context, model remains a variable.
- Keep time-context and tool-schedule rows.
- No backgroundMode/enableRunInBackground; subagents use activation and parent completion notifications.
- No agent-instructions dshHome override; skill-filesystem still has its own directory settings.
- No ctx.skills calls or new skill provider; the filesystem provider reads skills.

DSH 0.2.3 alignment (0.6.1, checked row by row against `packages/bundle/web-app/presets/standard.patch.yml`; **do not reconstruct rows from memory**):

- `tool-subagent` uses `modelSelection: true` + `modelDiscovery: true`; the old `modelSelectionSettings` was renamed and Schemastery keeps unknown keys, so a leftover silently disables subagent model selection (`src/tests/preset-patch.test.mts` asserts the old key is gone).
- `tool-subagent-control` sets `interrupt: false` explicitly (its Config defaults to true, otherwise the session also exposes `interrupt_agent`).
- `customSkillDirs` is one `!!js` expression returning an array: this package's skills first, then standard's `@deepseek-ai/dsh-agent-preset/skills` (which carries `dsh-doc`). The preset uses its own row rather than stacking, so a missing entry replaces standard's skill set.
  The two paths resolve from different bases: a bundle patch's `baseUrl` is the bundle directory, so this package can self-reference; `@deepseek-ai/dsh-agent-preset` is a host pipeline package that neither the bundle directory nor the profile can resolve (MODULE_NOT_FOUND, measured 2026-11-28), so it must fall back to `DSH_INSTALL_DIR` or the host entry `process.argv[1]`. The whole expression must catch: a throwing `!!js` fails the row and breaks the preset.
- Four standard rows are present: `tool-cordis`, `tool-document`, `tool-plugin-manager` (`disabled: !!js "!ctx.get('profileContext')"`), `tool-plugin-market` (`disabled: true`).
- `config.order: 1`, matching standard.
- The rule stands: one unresolvable row `name` marks the whole preset broken, so the mode selector drops Godot. `--dump-config` validates composition only and cannot detect this. A throwing row-level `!!js` has the same consequence (evaluation failure in `internal/config` fails the row), which makes the `customSkillDirs` package paths a high-risk edit; `src/tests/preset-patch.test.mts` pins the fallback form.

DSH 0.4.0-alpha.1 re-check (2026-12-24, 0.6.3): shipped `standard.patch.yml` adds a `progress-updates` row (after persona, before agent-instructions); drops the `delegation` group and `workflowEngine` isolate, flattening `tool-subagent-control` / `tool-subagent` / `tool-subagent-fork` to the preset top level; removes `workflow-ptc` / `tool-workflow` / `tool-ralph` together with the removed workflow/Ralph tools (a lingering row breaks the whole preset), plus the two disabled codex / claude-code migration rows. The preset here is updated; `src/tests/preset-patch.test.mts` asserts `progress-updates` is present and the old rows/isolate are gone.

DSH 0.4.1-alpha.1 re-check (2026-12-30, 0.6.4): shipped `standard.patch.yml` adds `@deepseek-ai/dsh-tool-cua` (`exposedTool: cua_run_code`; starting in 0.4.1 presets opt into native Computer Use explicitly, and the row waits lazily when CUA is off) and sets `availability: legacy` under the simplified session-mode layout. `preset-godot` adds `tool-cua` while staying on native tool calls and intentionally omitting `availability: legacy` so Godot remains visible by default. Host mounts now prefer Cordis `ctx.use()` with `plugin()` fallback, and `engines.dsh` moves to `>=0.4.1-alpha.1 <0.5.0-0`.
Perform desktop link development installation while the app is stopped, then materialize profile dependencies/bundles through its package manager. Use the dedicated hot-reload workflow for long-running web hosts; do not restart or create a substitute server without authorization.

## Official client and verification

The official client owns negotiation, discovery, notifications, images, reconnection. It connects with `versionNegotiation: {mode:'auto'}`: it probes `server/discover` first, enters the modern 2026-07-28 era when the server advertises it (per-request metadata plus a `subscriptions/listen` stream for tools/list_changed), and falls back to initialize otherwise. **Never probe a daemon's 2026 support with initialize** — 2026 has no handshake and the version rejection is misleading; send `server/discover` with the `MCP-Protocol-Version` and `Mcp-Method` headers. The daemon's stateless 2026 face does not support GET SSE (405), so direct-path notifications come only from the subscription stream.

Other dependencies: serverName unique per scope but reusable across Agent scopes; mcp__<serverName>__<rawName> names; scrubbed credential-shaped parent variables and DSH_*; no prompts, resources provided elsewhere. Verify actual source/schema on upgrades rather than reproducing an old description.

Run npm run typecheck, npm run build, npm test, npm run verify for every change. Tests cover managed blocks, both Config shapes, mounts, endpoint resolution/bootstrap, session-key derivation, path API, presets; `daemon-endpoint.test.mts` injects every dependency and never touches a real daemon/token. Use --dump-config for composition and separate real-host calls/visual attachment checks; mocks do not prove GUI acceptance. See [release](release.en.md).
