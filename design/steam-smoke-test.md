# Steam smoke test procedure (Phase 0.19)

Manual verification for the steamworks.js integration. CI runs mocked unit tests
only (`tests/network/SteamManager.test.ts`, `tests/network/SteamworksIntegration.test.ts`);
these procedures confirm the integration works against a **live Steam client**.

**Test App ID:** 480 (Valve's Spacewar) — no purchase or store config needed.
Override with `STEAM_APP_ID=<id>` once the real App ID exists.

## Known API limitation (read first)

steamworks.js v0.4 exposes **P2P primitives only** (`sendP2PPacket`,
`isP2PPacketAvailable`, `readP2PPacket`, `acceptP2PSession`) — there are **no
listen sockets** in the binding, and Steam never delivers a P2P packet to its own
sender. Consequences:

- A single-process send/receive loopback is impossible; Part B below covers
  real two-instance messaging instead.
- "SDR relay integration" for this project means client-side P2P primitives,
  not server registration (steamworks.js has no `ISteamGameServer`/GSLT API —
  dedicated-server hosting is tracked in
  `phase-10-11-support-dedicated-server-hosting-gslt-game-server-identity`).

## Part A — loopback harness (`npm run steam:smoke`)

Plain Node, no Electron. With Steam running:

```bash
npm run steam:smoke
```

Expected output (all `OK`, exit code 0):

1. init app 480 → prints persona name + SteamID64
2. register callbacks → numeric `SteamCallback` enum values (5 = LobbyChatUpdate,
   6 = P2PSessionRequest) register and disconnect cleanly. String names throw
   "Failed to convert napi value into enum `SteamCallback`" — this step is the
   live proof that SteamManager's peer-event/P2P-auto-accept wiring works.
3. create public lobby → prints lobby id
4. set lobby metadata (`serverName`/`owner`/`isPrivate`)
5. list lobbies → created lobby present in `getLobbies()` (polled up to ~2s —
   the native lobby cache updates via Steam callbacks and can lag a pump cycle
   behind creation)
6. leave lobby
7. generate web-API auth ticket → non-empty byte count

Any failure prints `[smoke] FAIL <step>` and exits non-zero. If init fails,
check that the Steam client is running and logged in.

Benign noise you may see at exit: `Trying to close low level socket support,
but we still have sockets open!` — steamworks.js's native teardown quirk after
`process.exit()`; not a failure.

## Part B — two-instance Electron host/join

1. Start the app twice: `npm run app:startDbg` in two terminals (or two macOS
   user sessions). Two Steam accounts are recommended — joining your own lobby
   with a single account can behave oddly; if single-account join misbehaves,
   switch to two accounts.
2. **Instance A** (host), devtools console:

   ```js
   await window.steam.getStatus()          // { available: true, identity: {...}, error: null }
   await window.steam.hostSession({ serverName: 'smoke' })  // → true
   ```

   **Checking `window.steam.getStatus()` in the running app:** `app:startDbg`
   opens DevTools detached automatically — switch to its **Console** tab and
   type `await window.steam.getStatus()`, then press Enter. A healthy result
   is `available: true` with your SteamID/persona and `error: null`. (Without
   the `Dbg` scripts there is no DevTools; use `app:startDbg` for any manual
   bridge poking.)

3. **Instance B** (client), devtools console:

   ```js
   // findSessions filters by the project tag by default — only Orbit Second
   // Stage lobbies are listed, never Spacewar strangers. Match A's server name
   // to pick the right one deterministically (case-insensitive).
   const lobbies = await window.steam.findSessions({ serverName: 'smoke' })
   await window.steam.joinSession(lobbies[0].lobbyId) // → 'success'
   ```

   ⚠️ Never join `findSessions({ projectTag: null })[0]` — that is the raw,
   unfiltered list and index 0 is a random stranger's lobby. The main-process
   tty logs `serverName`/`projectTag` on every join and warns when the tag is
   missing, so a wrong-lobby join is visible immediately.

   **Where the logs live:** SteamManager diagnostics (init identity, lobby
   creation, raw membership snapshots, probe targets, callback payloads,
   inbound packets) go through the shared Logger in the **Electron main
   process** — they appear in the terminal that launched each instance
   (`app-dev.mjs` inherits stdio), NOT the renderer DevTools console. Debug
   level is automatic for unpackaged runs; `STEAM_DEBUG=1` forces it in
   packaged builds.

4. Both instances should emit `peer-joined` via the event subscription:

   ```js
   window.steam.onEvent((e) => console.log('[steam]', e))
   ```

   **P2P session note:** steamworks.js's `SendP2PPacket` silently fails when no
   P2P session exists with the recipient. Sessions are established by the
   *receiving* side accepting via `acceptP2PSession` when a `p2PSessionRequest`
   callback fires — so neither side can send until both have probed. SteamManager
   now sends a tiny probe packet (`[0x53, 0x4f]` = "SO") to every known member
   after host/join and on every `peer-joined` event; the recipient's auto-accept
   (registered in `registerCallbacks`) completes the session bidirectionally.
   Probes are dropped silently by the inbound pump — they never surface as
   `message-received`. If B still does not receive A's packet, check that both
   instances registered callbacks (no `error` event in either console) and that
   ~1s has elapsed since join for the session exchange to complete.

5. **Instance A** sends a packet; **B** receives it through `onEvent` as a
   `message-received` event (data arrives as a plain `number[]`):

   ```js
   // A:
   await window.steam.sendToLobby(new TextEncoder().encode('hello'))
   ```

6. Leave/close: `await window.steam.leaveSession()` on both; `session-destroyed`
   events fire. Overlay toggles with **Shift+Tab** in both instances (best-effort
   on macOS — if it does not appear, that is a documented limitation, not a bug).

## Acceptance

- Part A exits 0 with Steam running.
- Part B completes steps 2–6 with typed results and events on both instances.
- With Steam **not** running: `npm run app:startDbg` still opens the window,
  `window.steam.getStatus()` reports `available: false` with a descriptive
  `error`, and no renderer crash occurs.