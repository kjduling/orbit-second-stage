---
tags:
  - feature
  - high
  - phase-8-systems
progress: 0
created: 2026-12-25T06:27:16.293Z
updated: 2026-12-25T06:27:17.746Z
---

# Implement the LockSystem with type cycling and sanity checks

**Why:** Spec 15 — locking is the combat spine: it drives the radar blip size, the HUD name/range/shields readouts, the 16x16 bracket cursor (red hostile / green friendly / blue planet / cyan moon), and the aiming cursor. Several phase-3/4/5 tickets left lock-state provider seams; this ticket is the implementation they all consume.

**What:** `src/sim/LockSystem.ts`:
- Lock state: { target: index or -1, type: LOCK_ENEMY | LOCK_FRIENDLY | LOCK_PLANET }
- `l` cycles the lock type with the console messages "Locking ENEMIES/FRIENDLIES/PLANETS"; `u` locks the nearest matching; `y`/`Y` cycle next/previous with wrap-around search skipping the current
- Eligibility: alive, not hidden, not invisible, correct faction; single-player additionally requires range2 < TARG_MAXRANGE2 (network games may lock any distance — leave the flag seam for phase-13)
- Planet lock: any non-hidden planet; moons cycled only within 5000 km squared
- CheckLock sanity every frame: unlock if the locked object is destroyed/hidden/invisible/out of range; auto-switch type when factions change (betray events call this — the phase-6 seam)
- Expose the provider surface the phase-5 HUD seams and the phase-3 view-lock LockedPositionProvider consume

**Read first:** docs/game_specification.md 15, 17.4 (cursor colors), 6.1; the lock-seam JSDoc markers in the phase-3/5 tickets.

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node. Services that touch localStorage take an injectable storage so tests run in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/LockSystem.ts with the lock-state model and the three lock types
- [ ] Implement cycle-type (with console messages), lock-nearest, and next/previous wrap-around cycling
- [ ] Implement eligibility rules including the SP range gate and the planet/moon 5000 km cycling rule
- [ ] Implement per-frame CheckLock sanity with auto type-switch, wired to the betray-event seam
- [ ] Connect the phase-5 HUD provider seams and the phase-3 view-lock position provider
- [ ] Add tests/sim/LockSystem.test.ts: cycling order + wrap, eligibility, sanity unlock, betray re-check
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md (lock bracket + aiming cursor render in-headset)

## Relations

- [depends-on implement-the-target-class-with-shields-and-the-ai-dispatch-seam](implement-the-target-class-with-shields-and-the-ai-dispatch-seam.md)
- [depends-on implement-the-world-entity-aggregate-with-the-spec-2-2-update-order](implement-the-world-entity-aggregate-with-the-spec-2-2-update-order.md)
- [blocks wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts](wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts.md)
- [blocks complete-the-section-2-2-frame-order-across-game-and-world](complete-the-section-2-2-frame-order-across-game-and-world.md)

## History

- type: created
  date: 2026-12-25T06:27:16.293Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
