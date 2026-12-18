---
assigned: Echo
progress: 1
created: 2026-12-18T16:28:19.900Z
completed: 2026-12-18T16:28:19.900Z
updated: 2026-12-18T16:29:27.348Z
---

# Phase 7.0: First-pass visual HUD matching original Orbit layout (Babylon GUI)

**Task ID:** 7.0
**Phase:** 7 — HUD & UI
**Type:** Feature | **Priority:** High

---

**Objective:**
Get the original Orbit game's HUD elements on screen as a visual-only first pass, modeled 1:1 from the reference screenshot of the original game. No functional wiring in this pass — state comes from placeholder values in `OrbitGameStage.buildHudState()`. Phase 7.1–7.3+ tickets replace the feed with real ECS reads and behavior.

**HUD elements delivered:**
- Center-screen reticle (small crosshair with gap)
- Circular radar bottom-center: navy fill, olive border, inner range ring (~52%), four diagonal quadrant dividers, blue planet blips projected relative to player heading
- Velocity indicator left of radar: scan-line bar + numeric readout; green = forward, red = backward (design/Orbit.md §4 color thresholds applied to shield bar too: green >66%, yellow >33%, red below)
- Shield thermometer right of radar (drains 100% → 0%)
- Weapon label (magenta, e.g. "PhotonRay") beside the shield bar
- Briefing text slot (orange, center-screen; hidden when empty)

**Implementation:**
- Rewrote `src/hud/Hud.ts` on Babylon GUI `AdvancedDynamicTexture.CreateFullscreenUI` (@babylonjs/gui ^9.29.0 installed) — replaces the earlier camera-parented DynamicTexture plane approach that mis-scaled (radar loomed over the whole scene)
- Screen-space layout recomputed from engine render size on resize; all controls non-hit-testable so ArcRotateCamera input passes through
- `HudState.ts` contract unchanged; `IHud` interface (create/update/dispose) preserved so `OrbitGameStage` wiring is untouched

**Deliverables:**
- `src/hud/Hud.ts` — Babylon GUI HUD renderer
- `tests/hud/hud.test.ts` — 9 tests: radar projection math, clamp01/emptyHudState, NullEngine lifecycle (create/update/dispose, idempotent dispose, pre-create update no-op)

**Verification:**
- `npm run shot` screenshot compared against the original-game reference (`.screenshots/hud-gui-v4.png`) — all elements match layout, colors, and proportions
- Full suite: 341 tests / 20 files passing; tsc clean; eslint clean

**Deferred to Phase 7.x tickets:**
- Real state feed (ECS reads) — 7.1 radar targets/factions, 7.2 shield bar behavior, 7.3 crosshair target-lock states
- Scan-line density polish on the bars (reference uses finer lines than current 32 cells)
- Per-mission configurable radar range

**Acceptance tests:**
- [x] HUD renders on screen via `npm run shot` without user intervention
- [x] Radar is circular with inner ring + 4 quadrant dividers + blips
- [x] Velocity readout shows signed speed, green/red by direction
- [x] Shield bar color-thresholds per design/Orbit.md §4
- [x] Unit tests pass; full suite green; lint + tsc clean

## Sub-tasks

- [x] Install @babylonjs/gui and rewrite Hud.ts on AdvancedDynamicTexture
- [x] Center reticle crosshair
- [x] Circular radar: fill, border, inner ring, quadrant dividers, blips
- [x] Velocity bar + numeric readout (green forward / red backward)
- [x] Shield thermometer with color thresholds
- [x] Weapon label + briefing text slot
- [x] Unit tests (radar projection, NullEngine lifecycle) — 9 passing
- [x] Screenshot-verify against original-game reference

## Relations

- [relates-to phase-7-1-implement-iradar-circular-radar-overlay](phase-7-1-implement-iradar-circular-radar-overlay.md)

## Comments

- author: Echo
  date: 2026-12-18T16:29:27.408Z
  Completed in one session with Echo. Key gotchas for whoever picks up 7.x: (1) @babylonjs/gui 9.40 renamed rotationZ→rotation, has no public Rectangle.clip, and Line uses x1/y1/x2/y2 — spokes are thin rotated Rectangles instead; (2) GUI controls default to 100% size, so the first layout() must always run or the screen fills with green cells (ask me how I know); (3) iterate visually with `npm run shot` per AGENTS.md.

## History

- type: created
  date: 2026-12-18T16:28:19.900Z
  column: Done
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
