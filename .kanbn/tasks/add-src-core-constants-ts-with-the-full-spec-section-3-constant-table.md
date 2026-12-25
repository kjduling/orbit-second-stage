---
tags:
  - feature
  - critical
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:16.781Z
updated: 2026-12-25T03:18:49.598Z
---

# Add src/core/Constants.ts with the full spec section 3 constant table

**Why:** Every simulation formula in the game depends on the unit system and magic numbers in docs/game_specification.md §3. The implementation plan mandates a single `src/core/Constants.ts` as the one source of truth — no magic numbers anywhere else in the codebase.

**What:** Transcribe the complete §3 constant tables (units, flight, gameplay, distance thresholds, planet LOD table) into `src/core/Constants.ts`, plus a regression-guard test that asserts every value equals the spec table (catches transcription typos forever).

**Read first:** docs/game_specification.md §3.1 (unit system — note the two different divisors KM_TO_UNITS1=6000 for radii vs KM_TO_UNITS2=0.006 for orbital distances; preserving both exactly is mandatory), §3.2 (flight constants), §3.3 (gameplay constants incl. pool sizes), §3.4 (distance thresholds + planet LOD range2 table). implementation_plan.md "Files → Core layer".

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/.

Constants that were defined-but-unused in the original (§25 item 10: MSL_EXPIRE, MSL_IDLE, TARGET_MSL_IDLE, MSL_MIN_AGE, MSL_VEL, MINFIREDIST, MAXFIREDIST, DEAD_TIME) must still be transcribed, each with a JSDoc note saying it is superseded/unused and citing §25.10, so the parity audit ticket has a complete inventory.

## Sub-tasks

- [ ] Create src/core/Constants.ts with a file-level JSDoc block referencing docs/game_specification.md §3
- [ ] Transcribe §3.1 unit constants: KM_TO_UNITS1 = 6000.0 (radii), KM_TO_UNITS2 = 6000/1e6 = 0.006 (orbital distances), missile speed divisor (kps / 6000), display rule (world units x KM_TO_UNITS1 = km)
- [ ] Transcribe §3.2 flight constants: THETA = 1.6 rad/s, DELTAV = 0.2 u/s², WARP_COEFF = 0.2, MAX_THROTTLE = 10000/6000, MAX_WARP_THROTTLE = 1e6/6000, FOV default 90 (range 5-180, ±5 step), clip near/far 0.01 / 100000, MAXDELTAT = 0.1
- [ ] Transcribe §3.3 gameplay constants: NMSLS 32, NBOOMS 32, BOOM_TIME 1.0, SHIELD_REGEN 5.0, NTARGETS 32, NMODELS 32, NPLANETS 34, NWAYPOINTS 32, NEVENTS 32, ACTIONS_PER_EVENT 64, NWEAPONS 10, NPLAYER_WEAPONS 4, NRINGS 4, NSTARS 2000, NSAVES 10, CONSLINES 10, CONSAGE 3.0, CONSHEIGHT 10, MSG_MAXAGE 30
- [ ] Transcribe §3.4 distance thresholds: TARGDIST 0.02 (squared compare 0.0004), TARG_MAXRANGE 50000 km (≈8.3333 u), gravity cutoff 200 u, RMIN 2.0, ring cull range2 > 200², and the planet LOD table (5²/25²/200²/5000²/50000² range2 bands with the matching stack/slice counts and point sizes)
- [ ] Annotate every defined-but-unused/superseded constant (§25 item 10) with a JSDoc note citing §25.10 and its superseding value
- [ ] Add tests/core/Constants.test.ts regression guard: one assertion per constant comparing against the literal spec value (grouped by §3.1-§3.4 so failures point at the right table)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [blocks implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [blocks implement-the-ship-base-class-with-vector-orientation-and-rotation](implement-the-ship-base-class-with-vector-orientation-and-rotation.md)
- [blocks implement-collision-detection-for-missiles-planets-and-the-player](implement-collision-detection-for-missiles-planets-and-the-player.md)
- [blocks implement-explosion-view-boom-pool-and-dynamic-lights](implement-explosion-view-boom-pool-and-dynamic-lights.md)

## History

- type: created
  date: 2026-12-25T01:27:16.781Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
