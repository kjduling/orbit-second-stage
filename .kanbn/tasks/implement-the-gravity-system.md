---
tags:
  - feature
  - high
  - phase-4-combat
progress: 0
created: 2026-12-25T03:18:49.932Z
---

# Implement the Gravity system

**Why:** Spec §14 — optional planetary gravity (g key, default OFF, single-player only). When on, it makes orbits feasible, slingshots possible, and punishes lingering near planets. Missiles always feel it; the player only in Newtonian mode; targets only in network games (dormant until phase-13).

**What:** `src/sim/Gravity.ts` — pure TS:
- `gravityAt(planets, pos): Vec3` — for every non-hidden planet within 200 u: Δv += d̂ · G · mass / r² where G = 0.025, r clamped ≥ RMIN = 2.0 (prevents singularity), mass = radius³ (planet-relative units)
- 200 u cutoff: planets beyond exert nothing (§3.4)
- Application rules: player (Newtonian model ONLY), all missiles (always, when gravity on), targets (network games only — dormant seam + JSDoc)
- Gravity toggle state lives in World (already surfaced by the World ticket); g key + console message ("Gravity ON/OFF") wiring lands in phase-8 — expose the toggle method here
- isStar exclusion: Sol does not exert gravity (§25 item 13 — verify the Planet isStar flag is respected)

**Read first:** docs/game_specification.md §14, §3.4 (RMIN, cutoff), §25 item 13; implementation_plan.md "Files → Gravity.ts".

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

## Sub-tasks

- [ ] Implement gravityAt per §14: G=0.025, mass=radius³, r clamped ≥ RMIN 2.0, 200 u cutoff, non-hidden only, isStar excluded
- [ ] Implement application rules: player Newtonian-only, missiles always-when-on, targets dormant seam with phase-13 JSDoc
- [ ] Expose the gravity toggle method (g-key wiring noted for phase-8); World already holds the state
- [ ] Add tests/sim/Gravity.test.ts: formula against hand-computed values, RMIN clamp (inside-radius case), 200u cutoff boundary, hidden/star exclusion, model-gating (Newtonian vs arcade), toggle off = zero contribution
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-world-entity-aggregate-with-the-spec-2-2-update-order](implement-the-world-entity-aggregate-with-the-spec-2-2-update-order.md)

## History

- type: created
  date: 2026-12-25T03:18:49.932Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
