# 0006: Session keys and listen lifetime

[中文](0006-session-key-listen-lifetime.md) | English

## Decision

Stateless MCP does not own application group/default-target state. Each shim generates a UUID and sends x-godot-session on every request. The daemon stores connected flag, groups, target per key. Keys are neither project paths nor authorization boundaries.

Active means at least one stream. Last-stream close enters Dormant; completing a streamless ordinary request enters IdleNoStream. Valid connect/listen may create keys; creation plus stream registration is atomic. Streams and in-flight requests prevent recycling.

## Current policy

The default limit is 1024 keys. The periodic sweep gives unconnected Dormant keys a 30-second handoff window and unconnected IdleNoStream keys a 10-minute TTL. Streamless keys that have called `godot_connect` expire 24 hours after their last activity. Tests can override all three durations through the environment. See `SessionKeyPolicy` for the effective values.

At capacity, a new connect or listen first reclaims an unconnected IdleNoStream key or an unconnected Dormant key past its handoff window. If none qualify, it reclaims a connected Dormant key past that window. Each tier selects its least recently active key. This frees slots left by short-lived shims while preserving connected IdleNoStream clients that work through ordinary requests. A returning client whose key was reclaimed calls `godot_connect` again with the groups it needs.

## Trade-offs/invariants

- Do not depend on protocol session IDs or bind keys to projects.
- Close-only cleanup leaks streamless keys; use an independent reaper.
- Use monotonic time.
- Ordinary requests include ping; do not restrict renewal to a tool-method whitelist.
- Listen close is not ordinary request completion and must preserve grace.
- Registry owns streams, in-flight count, capacity; exhaustion returns SESSION_LIMIT without displacing live keys.

Notifications fan out to all same-key streams with each stream’s ID. Legacy internal pumping/reconnection are implemented; modern host re-subscription remains incomplete, and last-frame replay is not full state restoration. See [runtime limits and diagnostics](../../plugin/godot-mcp-unified/server-dotnet/README.en.md).
