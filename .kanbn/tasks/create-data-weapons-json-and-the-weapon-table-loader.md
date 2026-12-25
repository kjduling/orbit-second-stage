---
tags:
  - feature
  - high
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:16.969Z
updated: 2026-12-25T05:34:52.220Z
---

# Create data/weapons.json and the WeaponTable loader

**Why:** Spec §7.1 defines the 10-weapon default table (4 player weapons + 6 spare slots). Missions can redefine weapons (§20.5), so the runtime needs a mutable weapon table loaded from JSON defaults with computed ranges.

**What:** `data/weapons.json` with the 10 default rows, plus `src/sim/WeaponTable.ts` — a loader that produces the runtime table and computes `range2 = (speed · expire)²` for every weapon (spec §7.1; the plan's tests/sim/WeaponTable.test.ts calls this out).

**Table (transcribe exactly; speeds are kps converted to u/s by ÷6000 — pick kps-in-JSON + convert-in-loader OR pre-converted u/s, document the choice in JSDoc):**
0 Laser 4000kps yield 20 idle 0.2s expire 1.0s renderer 1 yellow(1,1,0)
1 PhotonRay 5000 yield 30 idle 0.3 expire 0.75 renderer 2 blue(0,0,1)
2 IonGun 4000 yield 30 idle 0.5 expire 1.5 renderer 3 green(0,1,0)
3 Disruptor 3000 yield 60 idle 1.0 expire 1.5 renderer 4 yellow(1,1,0)
4-9 Spare 6000 yield 15 idle 2.0 expire 1.0 renderer 0 red(1,0,0)

**Quirk note:** mission weapon color tokens are divided by 256 not 255 (§25 item 7) — that conversion belongs to the mission-modifier ticket, but leave a JSDoc pointer here so nobody "fixes" it blindly later.

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create data/weapons.json with all 10 rows (name, speed, yield, idle, expire, renderer, color) transcribed from spec §7.1
- [ ] Implement src/sim/WeaponTable.ts: load defaults, expose the table, compute range2 = (speed·expire)² per weapon, provide a reset-to-defaults API for mission reload semantics (§20.7)
- [ ] JSDoc pointer to the §25.7 color-divide-by-256 quirk (consumed by the mission weapon-modifier ticket)
- [ ] Add tests/sim/WeaponTable.test.ts: all 10 defaults match the spec table, range2 computed correctly for each (e.g. Laser (0.6667·1.0)²), reset-to-defaults restores pristine state after mutation
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [blocks implement-the-missile-pool-fire-move-collide-pipeline](implement-the-missile-pool-fire-move-collide-pipeline.md)
- [blocks apply-the-per-mission-planet-and-weapon-modifiers](apply-the-per-mission-planet-and-weapon-modifiers.md)

## History

- type: created
  date: 2026-12-25T01:27:16.969Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
