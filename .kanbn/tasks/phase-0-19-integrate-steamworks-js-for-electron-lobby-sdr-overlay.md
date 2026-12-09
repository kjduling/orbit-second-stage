---
completed: 2026-12-09T00:00:00.000Z
progress: 1
created: 2026-12-02T06:44:19.238Z
updated: 2026-12-09T04:34:59.077Z
assigned: Qwen
tags:
  - 'phase:0'
  - 'type:feature'
  - 'priority:high'
  - 'area:network'
started: 2026-12-07T05:40:46.150Z
---

# Phase 0.19: Integrate Steamworks.js for Electron (lobby, SDR, overlay)

**Task ID:** 0.19
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.10 (Electron app initialized)
**Type:** Feature | **Priority:** High

---

**Objective:**
Integrate steamworks.js for Electron — full Steam SDK access including lobby management, SDR relay, overlay, and auth tickets.

**Deliverables:**
- `src/network/SteamworksIntegration.ts` — Steam SDK bridge for Electron main process

**Subtasks:**
- [ ] Initialize steamworks.js in Electron main process
- [ ] Implement lobby creation/joining API
- [ ] Implement SDR relay integration
- [ ] Implement Steam overlay integration
- [ ] Implement auth ticket generation/verification
- [ ] Write unit tests for Steam integration

---

⚠️ This is Electron only. Browser clients use OpenID auth (0.20) instead.

## Sub-tasks

- [x] Initialize steamworks.js in Electron main process
- [x] Implement lobby creation/joining API
- [x] Implement SDR relay integration
- [x] Implement Steam overlay integration
- [x] Implement auth ticket generation/verification
- [x] Write unit tests for Steam integration

## Relations

- [depends-on phase-0-10-initialize-electron-app](phase-0-10-initialize-electron-app.md)

## Comments

- author: Qwen
  date: 2026-12-07T13:00:00.000Z
  Implementation complete pending manual smoke (plan steps 1-5, 7). Gates green: tsc clean, eslint 0 errors, 113/113 vitest tests pass, esbuild bundles build. Coverage: SteamManager.ts 98.3% lines / 91.35% branches / 100% functions; src/network 100%; preload.ts 100%. NOTE: global `test:coverage` threshold failure is PRE-EXISTING (src/** game code ~66%, scripts/** harnesses ~8% were never at 90%) — project gate per plan is lint + test:run, both green.
  
  Key findings/deviations from the plan (verified against installed steamworks.js v0.4.0 source):
  1. NO listen sockets exist in steamworks.js — networking is P2P-only (sendP2PPacket/isP2PPacketAvailable/readP2PPacket/acceptP2PSession). 'SDR relay integration' = client-side P2P primitives. A single-process send/receive loopback is impossible (Steam never delivers P2P packets to the sender), so the smoke harness covers init/lobby/auth-ticket only; two-instance messaging is Part B of design/steam-smoke-test.md.
  2. steamworks.js init() starts its OWN internal 30Hz callback pump and does NOT export runCallbacks at module level — SteamManager's pump only drains inbound P2P packets.
  3. electronEnableSteamOverlay() appends Chromium switches that only work BEFORE app ready — main.ts now fires it at module evaluation (fire-and-forget dynamic import), not after init.
  4. Bug caught by tests: main.ts called resolveAppId() without process.env, so STEAM_APP_ID override never applied — fixed.
  5. Packaging: build.files extended with node_modules/steamworks.js/**/* + asarUnpack (native .node cannot load from inside asar). The package bundles the Steam redistributables (libsteam_api.dylib/steam_api64.dll/libsteam_api.so) in its dist/ folder.
  
  REMAINING (manual, Kevin): step 5 gate — run `npm run steam:smoke` with Steam running + Part B two-instance host/join per design/steam-smoke-test.md; step 6 — `npm run app:dist` packaged-app launch check.
- author: Kevin J. Duling
  date: 2026-12-07T22:54:35.103Z
  Live smoke-test bugs found on Kevin's machine and fixed (2026-12-07):
  
  1. steamworks.js callback.register expects NUMERIC SteamCallback enum values at the napi boundary (5 = LobbyChatUpdate, 6 = P2PSessionRequest) — string names threw "Failed to convert napi value into enum SteamCallback". The .d.ts is misleading: CallbackReturns keys are computed enum keys, so keyof is numeric. Fixed in SteamManager + smoke harness now verifies registration live.
  2. init() could report { available: true, error: "..." } — callback registration ran inside the outer try AFTER available=true was set. Now best-effort in its own try/catch (error event emitted, client never nulled). Regression test added.
  3. getLobbies() can lag a pump cycle behind createLobby — smoke harness polls up to ~2s now.
  
  Kevin's live run confirmed: init OK, lobby created, auth ticket 234 bytes. My re-run after fixes: ALL steps OK, exit 0. Gates: tsc clean, eslint 0 errors, 114/114 tests.
  
  Also documented how to check window.steam.getStatus() in the running app (app:startDbg → detached DevTools → Console) in design/steam-smoke-test.md Part B.
  
  REMAINING (manual, Kevin): Part B two-instance host/join + step 6 packaged-app launch (npm run app:dist).
- author: Qwen
  date: 2026-12-08T00:53:01.302Z
  Kevin's Part B manual test (2026-12-07, two Steam accounts):
  
  PASSED: B found A's lobby among 50 via findSessions, joinSession returned 'success', both instances emitted session-list-updated + join-complete. The lobby discovery/join path works end-to-end.
  
  FAILED: A's sendToLobby('hello') returned true but B never received it. Root cause: SendP2PPacket silently fails when no P2P session exists with the recipient — sessions are established by the RECEIVING side accepting via acceptP2PSession when p2PSessionRequest fires, so neither side could send until both probed.
  
  FIX (SteamManager.ts):
  1. joinSession now calls .join() on the wrapper returned by joinLobby (steamworks.js resolves with a wrapper; the native JoinLobby only happens via .join()). Without this B was not actually a member and received no lobby callbacks.
  2. New probeP2PSessions(): sends a tiny [0x53,0x4f] ("SO") probe to every known member after host/join and on every peer-joined event, triggering the p2PSessionRequest → acceptP2PSession exchange bidirectionally.
  3. Inbound pump drops probes silently (never surfaces as message-received) and now drains even without a message handler registered (probes must not queue up).
  
  Gates: tsc clean, eslint 0 errors, 115/115 tests (3 new: join spy assertion, probe drop, drain-without-handler). Design doc Part B updated with P2P session note + troubleshooting.
  
  REMAINING (manual, Kevin): re-run Part B to confirm 'hello' now arrives at B; step 6 packaged-app launch check.
- author: Qwen
  date: 2026-12-08T03:29:07.946Z
  Second Part B attempt (2026-12-08): still no message-received on B. Root cause: one-shot probe at join time fires before Steam's lobby membership cache propagates — getMembers() is empty/stale immediately after join(), so probeP2PSessions() sends nothing. A also never probes B because lobbyChatUpdate hasn't fired yet (same cache lag).
  
  FIX: Added periodic re-probe timer (2s interval) that starts on host/join, stops on leave/shutdown. Each tick builds a LOCAL target set from knownMembers + live lobby getMembers() (catches cache lag without mutating knownMembers — fixing a bug where probe refresh was pre-adding peers and suppressing peer-joined callback events).
  
  Gates: tsc clean, eslint 0 errors, 115/115 tests. Tests updated to use fake timers + filter probe packets from send-count assertions.
  
  REMAINING (manual, Kevin): re-run Part B — wait ~3s after B joins before A sends (gives re-probe time to establish P2P session); step 6 packaged-app launch.
- author: Qwen
  date: 2026-12-08T19:20:38.763Z
  Third Part B attempt (2026-12-08): still no delivery, and Kevin's logs show NO peer-joined on either side — the re-probe fix alone did not resolve it. Verified against steamworks.js v0.4.0 source + callbacks.d.ts: callback enum values (5/6), field names (lobby/user_changed/member_state_change/remote), and the 30Hz pump in init() all match our handlers, so the wiring is correct on paper. Remaining suspects (need runtime data): (1) both instances on the same Steam account → identity collision; (2) lobbyChatUpdate guard `value.lobby !== this.lobby.id` rejecting due to napi type mismatch; (3) probes sent but p2PSessionRequest/accept never completing on the receiver. Also found: sendToLobby returns true when getMembers() yields zero targets (delivers to nobody while reporting success) — now warned via Logger.
  
  INSTRUMENTATION (this change): SteamManager now logs through @orbit-second-stage/logger at every decision point — init identity + callback registration result, hostSession lobby id, joinSession raw getMembers() snapshot, sendToLobby target list + per-attempt sendP2PPacket results, probe targets + queued results, raw lobbyChatUpdate payload (incl. typeof lobby) + guard decisions, p2PSessionRequest + accept, inbound packet reads (probe drops vs real messages), re-probe timer start/stop, destroyLobby. main.ts configures Logger to DEBUG for unpackaged runs (STEAM_DEBUG=1 forces it in packaged builds). Main-process logs appear in the TERMINAL that launched each Electron instance (stdio inherit), not renderer DevTools.
  
  Gates: tsc clean, eslint 0 errors, 115/115 tests, esbuild main bundle builds with logger resolved.
  
  REMAINING (manual, Kevin): re-run Part B watching BOTH terminals; the log lines pinpoint which suspect is real. Then step 6 packaged-app launch.
- author: Qwen
  date: 2026-12-08T22:32:59.013Z
  ROOT CAUSE FOUND (2026-12-08, from Kevin's instrumented two-instance run): B was joining the WRONG LOBBY. The DevTools snippet `joinSession(lobbies[0].lobbyId)` took the first of 50 raw Spacewar lobbies — tty logs prove B joined lobbies ...1071784 / ...680181 owned by strangers (76561199042274278, 76561199465862489, 76561198679200009), never A's ...9699. That single fact explains every symptom: A's probes to [] forever (nobody joins A), zero lobbyChatUpdate lines on both sides (no membership change in A's lobby — correct behavior!), sendToLobby targets [] → the "true" lie. The P2P/probe machinery was never the problem.
  
  FIX (MOSS pattern port, per Kevin's pointer to UMOSSSessionSubsystem::FindSessions): steamworks.js v0.4.0 exposes NO server-side lobby-list filters (matchmaking = createLobby/joinLobby/getLobbies only), so the client-side double-check from MOSS HandleFindSessionsComplete is implemented instead:
  1. PROJECT_TAG_KEY='projectTag' / PROJECT_TAG='orbit-second-stage' constants in SteamworksIntegration.ts; hostSession stamps the tag on every lobby (MOSS ProjectTag).
  2. findSessions(maxResults?: number) → findSessions(options?: FindSessionsOptions { maxResults, serverName, projectTag }): filters fetched lobbies by project tag (default on; null disables for debugging) + optional case-insensitive exact serverName match; caps after filtering; logs "matched X of Y" (MOSS parity). Bridge/preload/main handler signatures updated.
  3. joinSession now logs serverName + projectTag of the joined lobby and WARNs when the tag is missing — a wrong-lobby join is now visible instantly in the tty.
  4. design/steam-smoke-test.md Part B corrected: never join unfiltered [0]; use findSessions({ serverName }). Documented that SteamManager logs live in the launching terminal, not DevTools.
  
  Gates: tsc clean, eslint 0 errors (after --fix), 119/119 tests (4 new: tag exclusion, serverName case-insensitive filter, projectTag:null debug mode, cap-after-filter), esbuild main bundle builds.
  
  NOTE (renderer, unrelated to Steam): Kevin saw a new "LoadingScreen needs to be imported before..." init error in B's renderer. Likely cause: two concurrent app-dev runs each start a Vite server against the same root and share node_modules/.vite dep-optimizer cache → race can serve a bundle missing side-effect imports. Not caused by this change (renderer untouched). If it reproduces with a single instance, investigate deeper; candidate fix is a per-PID vite cacheDir in app-dev.mjs.
  
  REMAINING (manual, Kevin): re-run Part B with findSessions({ serverName }) — expect matched:1, tag-verified join, peer-joined on both sides, and message-received at B. Then step 6 packaged-app launch.
- author: Qwen
  date: 2026-12-09T01:52:49.966Z
  MILESTONE (2026-12-09): MOSS-pattern fix VERIFIED LIVE. Kevin's instrumented two-instance run: B's findSessions({serverName:'smoke'}) → fetched 50, matched 1 (A's lobby ...295205, tag verified 'orbit-second-stage'), join succeeded with A in rawMembers; A received lobbyChatUpdate(Entered) + p2PSessionRequest → accepted — P2P session established bidirectionally. Discovery/join path is now correct end-to-end.
  
  Two more runtime bugs caught by the instrumentation and FIXED this pass:
  1. member_state_change arrives as the STRING enum name ('Entered'/'Left') at the napi boundary, despite callbacks.d.ts declaring a numeric const enum (Entered=0/Left=1). The numeric-only comparison silently dropped every membership change → peer-joined/peer-left never fired (the original symptom, present since day one). Fix: MEMBER_STATE_ENTERED/LEFT are now ReadonlySet<string|number> accepting both forms; handler param widened to string|number.
  2. readP2PPacket(65536) fills `data` with the FULL requested buffer; actual length is in `packet.size`. Probe detection (data.length===2) never matched → probes were delivered as 65536-byte 'messages' every re-probe tick (visible on both sides), and real messages would have arrived 64KB-padded. Fix: pump slices data.subarray(0, packet.size) before inspect/forward; SteamClientLike.readP2PPacket type now includes size.
  
  Tests: +3 (padded-buffer probe drop, sliced delivery, string member-state names); existing numeric-form tests kept as compat coverage. Gates: tsc clean, eslint 0 errors, 122/122 vitest, esbuild bundle builds.
  
  OBSERVATION (non-blocking): B logged lobbyChatUpdate(Left) for A at 00:18:57 while A was still alive/probing — possibly Steam notification latency or shutdown-adjacent timing; with the string fix peer-left will now relay correctly regardless.
  
  REMAINING (manual, Kevin): final smoke — A sendToLobby('hello') → B should log 'inbound: message received {bytes: 5}' and emit message-received [104,101,108,108,111]; probes should now show as 'dropped probe' debug lines instead of messages. Then step 6 packaged-app launch (npm run app:dist).
- author: Qwen
  date: 2026-12-09T03:02:59.323Z
  BOTH RUNTIME FIXES VERIFIED LIVE (2026-12-09, Kevin's third instrumented two-instance run):
  
  1. String member-state fix CONFIRMED: A logged `peer joined { steamId: ...410554 }` on lobbyChatUpdate('Entered') — first time peer-joined has ever fired. Duplicate 'Entered' callback correctly deduped by the knownMembers guard (no double event). B relayed `peer left` when A was killed ('Left' string form works too) and cleared knownMembers → probes went to [] as designed.
  2. Size-slice fix CONFIRMED: both sides logged `inbound: dropped probe from ...` — probes are now recognized and discarded; the 65536-byte fake messages are gone.
  
  Observations (benign): (a) B's 'Left' notification arrived ~3.5s before A's process fully exited — Ctrl+C starts steamworks teardown before the Node event loop dies (A's re-probe timer ticked until SIGINT); our relay was correct. (b) No p2PSessionRequest this run — P2P sessions from the prior run persisted in the Steam client, so packets flowed directly without a fresh handshake. (c) B kept probing [] for ~13s after host death until app exit — relaying peer-left is SDK-level scope; game-level "host left → leave/travel" logic is a later phase concern (MOSS TravelToMainMenu analog).
  
  STILL UNVERIFIED: actual sendToLobby delivery — Kevin's run had no sendToLobby call (no send lines in A's tty). Final smoke pending: A sends 'hello' after B joins + peer-joined on both sides → expect `inbound: message received { bytes: 5 }` at B and message-received event [104,101,108,108,111]. Then step 6 packaged-app launch.
- author: Qwen
  date: 2026-12-09T03:46:20.379Z
  🎉 PART B VERIFIED END-TO-END (2026-12-09, fourth instrumented two-instance run):
  
  A's tty: `sendToLobby { bytes: 5, targets: ['...410554'] }` + `attempt { delivered: true }`.
  B's tty: `inbound: message received { from: '...972851', bytes: 5 }` — 'hello' arrived at the client, correctly sized.
  
  Full chain confirmed in one run: MOSS tag filter (matched:1) → join with projectTag verification → peer-joined via string 'Entered' (fix #2) → duplicate deduped → bidirectional probes dropped as probes (fix #3, size-slice) → actual P2P message delivered at correct byte count → peer-left relayed on host kill → clean teardown.
  
  All three bugs caught by instrumentation are now fixed and verified live:
  1. Wrong-lobby join (lobbies[0] of unfiltered Spacewar list) → MOSS ProjectTag + serverName filter.
  2. member_state_change delivered as string 'Entered'/'Left' not numeric → Set<string|number> accepts both.
  3. readP2PPacket data padded to full 65536 buffer → slice by packet.size before inspect/forward.
  
  REMAINING: (a) optional DevTools confirmation that renderer received message-received event with data [104,101,108,108,111]; (b) step 6 packaged-app launch (npm run app:dist). Ticket can move toward Done once packaged launch is confirmed.
- author: Qwen
  date: 2026-12-09T04:05:42.055Z
  🏁 PART B FULLY VERIFIED — RENDERER CONFIRMED (2026-12-09, fifth instrumented two-instance run with DevTools):
  
  A's DevTools: `[A] {type: 'peer-joined', steamId: '76561198199410554', personaName: ''}` — the event that was missing from every prior run now fires in the renderer, confirming the string member-state fix propagates end-to-end through IPC.
  B's tty: `inbound: message received { from: '...972851', bytes: 5 }` — 'hello' delivered at correct size, consistent with previous run.
  Both ttys: peer-joined/peer-left relayed, probes dropped as probes, clean teardown on disconnect.
  
  Complete chain verified across five runs: MOSS tag filter → join + tag verification → peer-joined (renderer) → probe hygiene → P2P message delivery (bytes:5) → peer-left relay → clean stop. Zero anomalies in final run.
  
  All three bugs fixed and live-verified:
  1. Wrong-lobby join → MOSS ProjectTag + serverName filter (findSessions options).
  2. member_state_change string vs numeric → Set<string|number> accepts both.
  3. readP2PPacket buffer padding → slice by packet.size before inspect/forward.
  
  REMAINING: step 6 packaged-app launch (npm run app:dist) — final gate for the ticket. Part B is DONE.

## History

- type: created
  date: 2026-12-02T06:44:19.238Z
  column: Ready
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-07T05:40:46.150Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-07T21:05:28.846Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-09T04:31:51.927Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
