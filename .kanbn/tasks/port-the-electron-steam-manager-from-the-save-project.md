---
tags:
  - feature
  - high
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:17.040Z
updated: 2026-12-25T07:10:13.523Z
---

# Port the Electron SteamManager from the SAVE project

**Why:** Kevin's decision: the Steam groundwork from the sibling SAVE project (../SAVE-orbit-second-stage-SAVE) gets ported INTO the foundation phase so both Electron and web can connect to Steam from day one. That project's phase-0.19 ticket (see .kanbn/tasks/phase-0-19-integrate-steamworks-js-*.md and its comment thread — a goldmine of five rounds of live-debugging lessons) produced a battle-tested electron/steam/SteamManager.ts using steamworks.js ^0.4.0, verified end-to-end with two live Steam instances.

**What:** Port `{SAVE}/electron/steam/SteamManager.ts` into `electron/steam/SteamManager.ts` here, adapting it to THIS repo's conventions.

**Critical adaptations (do not skip — each is a hard-won bug fix from the SAVE project):**
1. Logger: SAVE used a workspace package (@orbit-second-stage/logger); this repo uses `src/util/Logger.ts` — rewrite all logging imports/calls to the local Logger (level discipline per coding standards §8).
2. Callback registration needs NUMERIC SteamCallback enum values at the napi boundary (5 = LobbyChatUpdate, 6 = P2PSessionRequest). String names throw. The .d.ts is misleading — keep SAVE's numeric constants with the explanatory comment.
3. member_state_change arrives as the STRING 'Entered'/'Left' despite numeric typings — SAVE uses ReadonlySet<string|number> accepting both forms. Keep it.
4. readP2PPacket(65536) pads data to the full buffer — actual length is packet.size; SAVE slices data.subarray(0, packet.size). Keep it (probe detection depends on it).
5. P2P sessions must be probed: SAVE sends a tiny [0x53,0x4f] ("SO") probe to every known member on host/join and on every peer-joined, plus a 2s periodic re-probe timer (lobby membership cache lags). Inbound pump drops probes silently. Keep the whole mechanism.
6. joinSession must call .join() on the wrapper steamworks.js resolves with — native JoinLobby only happens via .join().
7. findSessions filters by projectTag + optional serverName (the "MOSS pattern") — without it you join random strangers' lobbies (THE root-cause bug in SAVE). Update the PROJECT_TAG constant to 'orbit-second-stage'.
8. Overlay: electronEnableSteamOverlay() appends Chromium switches that only work BEFORE app ready — must fire at module evaluation, not after init.
9. App ID: keep SAVE's resolveAppId() with the process.env STEAM_APP_ID override (SAVE had a bug where the override never applied — fixed; don't regress it) and the Spacewar dev-app fallback for smoke testing.
10. steamworks.js is a NATIVE addon: add it to package.json dependencies (pin ^0.4.0), add node_modules/steamworks.js/**/* to build.files and asarUnpack in the electron-builder config (native .node cannot load from inside asar). Load it LAZILY so the app runs perfectly without Steam present (implementation_plan.md Phase 2 fallback rule — never hard-fail).

**Wiring:** initialize from electron/Main.ts on a best-effort basis (try/catch; log status; the game must boot with or without Steam). Main-process logs land in the launching TERMINAL, not renderer DevTools (document in JSDoc — it cost SAVE hours).

**Scope boundary:** main-process Steam client only. The renderer-facing IPC bridge + smoke harness is the NEXT ticket. Dedicated-server/relay work (SAVE phase-0.18 RelayServer, phase-0.21 ServerDiscovery) is deliberately deferred per Kevin — do NOT port those.

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Copy {SAVE}/electron/steam/SteamManager.ts to electron/steam/SteamManager.ts; adapt all logging to src/util/Logger.ts (no console.*, no workspace package imports)
- [ ] Preserve every documented fix: numeric callback enums (5/6), string-or-numeric member states, packet.size slicing, SO-probe + 2s re-probe timer + silent probe drop, joinSession().join(), projectTag/serverName findSessions filtering (tag = orbit-second-stage)
- [ ] Add steamworks.js ^0.4.0 to dependencies; update package.json build.files + asarUnpack for the native .node; confirm lazy loading (app boots fine with Steam absent)
- [ ] Wire best-effort Steam init into electron/Main.ts (fire overlay switches at module evaluation per the app-ready constraint; log Steam availability state at debug level)
- [ ] Port the SAVE unit tests for SteamManager into tests/ adapted to this repo (callback registration, probe drop, size slicing, member-state forms, join wrapper, tag filtering)
- [ ] Keep the STEAM_APP_ID env override + Spacewar fallback working; add JSDoc noting main-process logs appear in the launching terminal
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] Live smoke: npm run app:startDbg with Steam running — terminal logs show Steam init identity + callback registration result; app still boots normally with Steam NOT running (graceful unavailable path)

## Relations

- [depends-on set-up-electron-desktop-build](set-up-electron-desktop-build.md)
- [blocks wire-the-steam-ipc-bridge-and-two-instance-smoke-harness](wire-the-steam-ipc-bridge-and-two-instance-smoke-harness.md)
- [blocks implement-steam-network-transport-over-p2-p-lobbies](implement-steam-network-transport-over-p2-p-lobbies.md)

## History

- type: created
  date: 2026-12-25T01:27:17.040Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
