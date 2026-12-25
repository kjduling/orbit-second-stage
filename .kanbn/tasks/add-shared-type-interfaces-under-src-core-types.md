---
tags:
  - feature
  - high
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:16.818Z
updated: 2026-12-25T06:27:16.767Z
---

# Add shared type interfaces under src/core/types/

**Why:** The simulation layer must stay Babylon-free and DOM-free (coding standards §3), so all cross-cutting types are plain TS interfaces with zero engine dependencies. implementation_plan.md "Types" sketches them; this ticket materializes them one-per-file.

**What:** Create the shared interfaces under `src/core/types/`, one file per interface, named exactly after the interface (coding standards §1). Types are type-only — no runtime code, no tests needed (they emit no statements), but every file gets the file-level JSDoc + spec reference.

**Files to create (each its own file):**
- `Vec3.ts` — the plain {x,y,z} triple used throughout the sim (no Babylon Vector3 imports!)
- `WeaponDef.ts` — §7.1 weapon row (name, speed, yield, idle, expire, renderer, color, range2)
- `PlanetDef.ts` — §11.1 data-table row (name, texFile, radiusKm, distGame, distReal, obliquityDeg, periodDays, isMoon, primaryIndex)
- `RingDef.ts` — §12 ring row (primary, r1Km, r2Km, texFile)
- `TargetStats.ts` — mission `object` block (§20.3)
- `MissileState.ts` — §3.3 missile record (pos, vel, age, friendly, weapon, owner; owner -1 = player)
- `Preferences.ts` — §23.1 preferences (camelCased keys per the plan's sketch; reserve the XR comfort keys snapTurn/smoothRotation/vignette/warpInVr with a JSDoc note that phase-9-webxr consumes them)
- `NetworkTransport.ts` + `NetPacket.ts` — the Phase-3 multiplayer seam from implementation_plan.md "Types" (sim code only ever sees this interface)

**Enum rule (important, juniors read this wrong):** enums are NOT collected here. Per coding standards §1 and the Logger.ts precedent, each enum lives in the file of the module that owns it — `FlightModel` will live in PlayerShip.ts, `GameState` in Game.ts, `LockType` in LockSystem.ts, trigger/action kinds in EventSystem.ts. Put that rule in the JSDoc where relevant so nobody builds an Enums.ts.

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/core/types/Vec3.ts (plain {x,y,z}, no Babylon imports) with file-level JSDoc
- [ ] Create src/core/types/WeaponDef.ts mirroring spec §7.1 weapon rows; document where the MissileRenderer enum will co-locate (MissileView owns it per the co-location rule)
- [ ] Create src/core/types/PlanetDef.ts mirroring spec §11.1 table columns plus fields the data file needs for GLB-model bodies and the isStar concept (§25 item 13)
- [ ] Create src/core/types/RingDef.ts mirroring spec §12
- [ ] Create src/core/types/TargetStats.ts mirroring the mission object block (§20.3)
- [ ] Create src/core/types/MissileState.ts mirroring §3.3 (owner -1 = player convention documented)
- [ ] Create src/core/types/Preferences.ts mirroring §23.1 with camelCased keys and reserved XR comfort keys (snapTurn, smoothRotation, vignette, warpInVr) documented as phase-9 inputs
- [ ] Create src/core/types/NetworkTransport.ts and src/core/types/NetPacket.ts from the implementation_plan.md Types sketch (connected, send, receive, isHost; channel reliable/unreliable)
- [ ] Verify every file compiles under strict tsc and that nothing in src/core/types imports @babylonjs/* or DOM types
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [blocks add-the-network-transport-seam-with-null-transport-and-platform-factory](add-the-network-transport-seam-with-null-transport-and-platform-factory.md)
- [blocks implement-collision-detection-for-missiles-planets-and-the-player](implement-collision-detection-for-missiles-planets-and-the-player.md)
- [blocks load-and-validate-the-mission-files-with-the-mission-file-loader](load-and-validate-the-mission-files-with-the-mission-file-loader.md)
- [blocks persist-preferences-to-local-storage-with-preferences-service](persist-preferences-to-local-storage-with-preferences-service.md)

## History

- type: created
  date: 2026-12-25T01:27:16.818Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
