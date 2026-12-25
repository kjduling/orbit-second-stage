---
tags:
  - feature
  - high
  - phase-4-combat
progress: 0
created: 2026-12-25T03:18:49.376Z
---

# Implement shields damage and the death-restart flow

**Why:** Spec §8.5-§8.6 + §9 — shields, damage resolution, and what happens when things die. Single-player death is a FULL MISSION RESTART (score zeroed), which surprises players and must be exact for parity.

**What:**
- Player shields (§9.1): maxshields default 100, regenerate at SHIELD_REGEN=5/s capped at max, ALWAYS (no post-hit delay — parity)
- Target shields (§9.2): per-object maxshields/shieldregen (mission-tunable), regen in the target update; the shields ticket for Target class (phase-6) consumes these rules — implement the resolution logic here as sim functions
- Missile→target hit (§8.5): boom at missile position size yield/100 (ExplosionView seam); target.shields −= yield (floor 0); shields-triggered events check (EventSystem seam, value=target name, fvalue=threshold); if shields ≤ 0: boom at target position size 1.0, destroy → player.score += target.score, lock sanity recheck seam (phase-8), destroy events fire
- Missile→player hit (§8.6): screen flashes RED (palette_flash=2 seam); player.shields −= yield; if vulnerable and shields < 0 → death handling; shields reset to 100 if negative
- Death (§9.3 + §4.6): SINGLE-PLAYER = immediate mission restart (InitPlayer + full mission reload, score 0, gravity switched off, message "You were killed!  Restarting mission." — note the double space in the original string, parity) via a MissionReload seam (phase-6 implements; no-op + log until then). Crashing into a planet (§4.6): explosion at planet.pos + (player.pos−planet.pos)·1.05 size 1.0, same restart flow, message "You hit %s and died!\Restarting mission." (the \ renders as newline — §18.2)
- DEAD1/DEAD2: states exist (§2.1) but SP bypasses them (§25 item 9) — document, do not engage
- Vulnerable/invulnerable toggle surface (i key, SP only — key wiring phase-8)

**Read first:** docs/game_specification.md §8.5, §8.6, §9.1-§9.3, §4.6, §25 item 9; implementation_plan.md "Files" + Testing notes.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

## Sub-tasks

- [ ] Implement player shield regen (5/s, capped, always-on) and the target shield resolution rules as sim functions
- [ ] Implement missile→target hit resolution: boom seam (yield/100), shields subtraction with floor 0, shields-event check seam, kill path (boom size 1.0, score award, lock-recheck + destroy-event seams)
- [ ] Implement missile→player hit: red-flash seam, shield subtraction, negative-shields reset to 100, vulnerable-gated death
- [ ] Implement the SP death flow: mission-restart seam (InitPlayer + reload + score 0 + gravity off + exact message strings incl. the double space), planet-crash variant with the §4.6 boom position formula, DEAD1/DEAD2 bypass documented per §25.9
- [ ] Implement the vulnerable/invulnerable toggle surface (i-key wiring noted for phase-8)
- [ ] Add tests: regen cap + always-on behavior, hit resolution math (yield subtraction, floor), kill path score award, player death triggers restart seam exactly once, crash boom position formula, vulnerable gating, shields-reset-after-death
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-missile-pool-fire-move-collide-pipeline](implement-the-missile-pool-fire-move-collide-pipeline.md)
- [depends-on implement-player-ship-newtonian-flight-with-warp-and-full-stop](implement-player-ship-newtonian-flight-with-warp-and-full-stop.md)

## History

- type: created
  date: 2026-12-25T03:18:49.376Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
