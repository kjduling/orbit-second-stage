---
tags:
  - feature
  - high
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:17.168Z
---

# Port Steam OpenID 2.0 auth for web clients from the SAVE project

**Why:** Browser clients cannot use steamworks.js (native addon, Electron main-process only). The SAVE project solved web-side Steam identity with Steam OpenID 2.0 + Web API verification (its phase-0.20 ticket, Done, 40 tests). Kevin's decision: port it in the foundation so web has a Steam identity path from day one.

**What:** Port `{SAVE}/src/network/OpenIdAuth.ts` + its 40-test suite into this repo, adapted to src/util/Logger.ts.

**What the module does (keep all of it):**
- buildOpenIdLoginUrl(): OpenID 2.0 checkid_setup redirect to steamcommunity.com/openid/login (namespace + identifier_select constants are SPEC-MANDATED http URLs — SAVE carries // NOSONAR annotations with explanations; keep them, they are not security bugs)
- SteamOpenIdAuthenticator.handleCallback(): full verification chain — claimed_id parse to SteamID64 (strict https + digits-only), CSRF binding on openid.return_to, optional realm check, stale-callback defense via response_nonce freshness (fail-closed), signed-field reconstruction (including the "op" shorthand) re-validated with Steam check_authentication, then CheckAppOwnership gate
- Typed OpenIdAuthError with codes: MissingParameter, InvalidClaimedId, ReturnToMismatch, RealmMismatch, ExpiredCallback, InvalidSignature, AppNotOwned, NetworkError
- Injectable seams: OpenIdVerificationClient + AppOwnershipClient interfaces with fetch-based defaults using injected FetchLike (tests run instantly with fakes — no network)
- toVerifiedPeerId(): bridges a verified SteamID64 into peer identity (future NetworkTransport wiring)

**Web bundle discipline:** keep this module behind a lazy/dynamic import so the v1.0 web bundle does not ship OpenID code until a multiplayer-enabled build asks for it (verify chunk separation in vite build output).

**Scope boundary:** identity only. The relay server / WebSocket gameplay transport from SAVE is deferred (dedicated-server work comes much later per Kevin).

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Port src/network/OpenIdAuth.ts adapted to this repo Logger; preserve the NOSONAR-annotated spec-mandated constants and the linear-time signature-response parser (SAVE refactored it to avoid regex backtracking + Sonar cognitive-complexity flags — keep the refactored five-step handleCallback)
- [ ] Port all unit tests (happy + sad paths: valid SteamID64 + ownership confirm; forged claimed id, missing params, return_to/realm mismatch, stale nonce, invalid signature, app-not-owned, HTTP failures)
- [ ] Ensure the module is lazily importable so the default web bundle excludes it (check vite build chunk output)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## History

- type: created
  date: 2026-12-25T01:27:17.168Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
