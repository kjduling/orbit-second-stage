---
tags:
  - feature
  - high
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:17.101Z
updated: 2026-12-25T07:10:13.599Z
---

# Wire the Steam IPC bridge and two-instance smoke harness

**Why:** SteamManager (previous ticket) lives in the Electron main process; the renderer needs a typed, context-isolated bridge to it, and the repo needs the two-instance smoke harness that proved the whole chain live in the SAVE project. This ticket ports both.

**What:**
1. Port `{SAVE}/src/network/SteamworksIntegration.ts` — the contract-first pure-TS module (no native imports; SteamClientLike interface seam so unit tests inject fakes). Includes FindSessionsOptions {maxResults, serverName, projectTag} with the MOSS-pattern filtering and "matched X of Y" logging.
2. Extend `electron/Preload.ts` with the contextBridge API: hostSession, joinSession, findSessions, sendToLobby, getStatus + event relay (peer-joined, peer-left, message-received, session-list-updated). Keep contextIsolation:true, nodeIntegration:false.
3. Port `{SAVE}/scripts/steam-smoke.mjs` + replace the current package.json placeholder ("steam:smoke": "echo TBD node scripts/steam-smoke.mjs") with the real script.
4. Port/adapt `{SAVE}/design/steam-smoke-test.md` into docs/ (Part A single-instance init/lobby/auth-ticket; Part B two-instance host/join with the CRITICAL warning: never join lobbies[0] of the unfiltered list — always findSessions({serverName}) and verify the projectTag).

**Context for juniors:** the SAVE phase-0-19 ticket comment thread documents why every piece exists — read it before touching anything. Key verified facts: steamworks.js has NO listen sockets (P2P only); init() runs its own 30Hz pump; single-process send/receive loopback is impossible (Steam never delivers P2P packets to the sender), so smoke testing must use two instances.

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Port SteamworksIntegration.ts to src/network/ with Logger adaptation and projectTag constant orbit-second-stage
- [ ] Extend electron/Preload.ts with the typed contextBridge Steam API + event relays; keep isolation settings
- [ ] Port scripts/steam-smoke.mjs and wire the real steam:smoke npm script (remove the echo TBD placeholder)
- [ ] Port design/steam-smoke-test.md to docs/steam-smoke-test.md with the wrong-lobby warning and the wait-~3s-after-join guidance
- [ ] Port SteamworksIntegration unit tests (tag exclusion, serverName case-insensitive filter, projectTag:null debug mode, cap-after-filter)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] Live verification (needs Kevin + two Steam accounts): Part A init/lobby/auth-ticket passes; Part B two-instance host/join delivers a message both ways with probes logged as dropped — record the result as a comment on this ticket

## Relations

- [depends-on port-the-electron-steam-manager-from-the-save-project](port-the-electron-steam-manager-from-the-save-project.md)
- [blocks smoke-electron-parity-with-the-steam-absent-fallback](smoke-electron-parity-with-the-steam-absent-fallback.md)
- [blocks implement-steam-network-transport-over-p2-p-lobbies](implement-steam-network-transport-over-p2-p-lobbies.md)

## History

- type: created
  date: 2026-12-25T01:27:17.101Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
