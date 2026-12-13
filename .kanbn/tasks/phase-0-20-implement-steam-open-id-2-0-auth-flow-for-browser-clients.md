---
progress: 1
completeSubTasks: true
assigned: Qwen
created: 2026-12-02T06:44:54.768Z
updated: 2026-12-12T20:21:20.694Z
tags:
  - 'phase:0'
  - 'type:feature'
  - 'priority:high'
  - 'area:network'
started: 2026-12-12T19:24:43.624Z
completed: 2026-12-12T20:21:20.641Z
---

# Phase 0.20: Implement Steam OpenID 2.0 auth flow for browser clients

**Task ID:** 0.20
**Phase:** 0 — Foundation
**Dependencies:** None (independent of Electron)
**Type:** Feature | **Priority:** High

---

**Objective:**
Implement Steam OpenID 2.0 flow for browser clients: browser → OpenID login → SteamID64 verification via Web API.

**Deliverables:**
- `src/network/openid-auth.ts` — browser OpenID 2.0 login flow

**Subtasks:**
- [ ] Implement OpenID login redirect to Steam
- [ ] Implement callback handler for Steam auth response
- [ ] Verify SteamID64 via Steam Web API
- [ ] Implement CheckAppOwnership confirmation
- [ ] Handle invalid/expired tokens gracefully
- [ ] Write unit tests for auth flow

---

⚠️ This is browser-only. Electron uses Steamworks.js (0.19) instead.

## Sub-tasks

- [x] Implement OpenID login redirect to Steam
- [x] Implement callback handler for Steam auth response
- [x] Verify SteamID64 via Steam Web API
- [x] Implement CheckAppOwnership confirmation
- [x] Handle invalid/expired tokens gracefully
- [x] Write unit tests for auth flow including happy and sad paths

## Comments

- author: Qwen
  date: 2026-12-02T07:00:00.000Z
  Split from grouped ticket phase-0-18-0-21. This is the OpenID auth subtask.
- author: Qwen
  date: 2026-12-12T20:20:11.209Z
  Implemented per the contract-first pattern from Phase 0.18/0.19 (pure TS, no native imports, injectable seams).
  
  Delivered src/network/OpenIdAuth.ts (ticket said openid-auth.ts; renamed to match the PascalCase convention of RelayServer.ts / SteamworksIntegration.ts):
  - buildOpenIdLoginUrl(): OpenID 2.0 checkid_setup redirect to steamcommunity.com/openid/login (ns, identity/claimed_id identifier_select, return_to, optional realm).
  - SteamOpenIdAuthenticator.handleCallback(): full verification chain — claimed_id parse to SteamID64 (strict https + digits-only), CSRF binding on openid.return_to, optional realm check, stale-callback defense via response_nonce freshness (fail-closed), signed-field reconstruction (incl. the "op" shorthand) re-validated with Steam via check_authentication, then CheckAppOwnership gate.
  - Typed OpenIdAuthError with OpenIdAuthErrorCode: MissingParameter, InvalidClaimedId, ReturnToMismatch, RealmMismatch, ExpiredCallback, InvalidSignature, AppNotOwned, NetworkError — invalid/expired tokens all rejected gracefully.
  - Seams: OpenIdVerificationClient + AppOwnershipClient interfaces with fetch-based defaults (HttpOpenIdVerificationClient, HttpAppOwnershipClient) using injected FetchLike; publisher-key handling stays server-side (Phase 11.12 finalizes the live CheckAppOwnership response contract).
  - toVerifiedPeerId(): bridges into RelayServer.ts assignPeerId explicit-id seam so a verified SteamID64 becomes the WebSocket peer identity.
  
  Tests: tests/network/OpenIdAuth.test.ts — 40 tests, all happy + sad paths from the ticket (valid SteamID64, CheckAppOwnership confirms ownership; forged claimed id, missing params, return_to/realm mismatch, stale nonce, invalid signature, app-not-owned denial, HTTP/transport failures).
  
  Verification: vitest full suite 212/212 passed, tsc --noEmit clean, eslint clean (prettier auto-fixed).
- author: Qwen
  date: 2026-12-13T00:27:12.680Z
  SonarQube follow-up: cleared all 4 warnings on src/network/OpenIdAuth.ts.
  
  1. Two "insecure http protocol" flags (STEAM_OPENID_NS, STEAM_OPENID_IDENTIFIER_SELECT): false positives — these are spec-mandated OpenID 2.0 namespace identifiers, never fetched over the network. Annotated with // NOSONAR + explanatory doc comments (https would break Steam interop).
  2. Regex backtracking flag on parseCheckAuthenticationResponse: replaced /(?:^|\n)\s*is_valid\s*:\s*true/i with a linear-time line-by-line exact comparison (split on newline, trim, lowercase, compare to 'is_valid:true'). Also CRLF-tolerant now; slightly stricter (no whitespace around the colon), which is fine since Steam emits exactly 'is_valid:true'.
  3. Cognitive complexity 16 > 15 on handleCallback: refactored into five private step methods (verifyIdentity, enforceCsrfBinding, enforceFreshness, verifySignature, confirmOwnership). handleCallback now reads as the flow outline; behavior unchanged.
  
  Verified: 40/40 OpenIdAuth tests pass, full suite 212/212, tsc --noEmit clean, eslint clean, workspace health back to 100 with zero warnings.

## History

- type: created
  date: 2026-12-02T06:44:54.768Z
  column: Ready
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-12T19:24:43.624Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-12T20:20:11.188Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-12T20:21:20.641Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
