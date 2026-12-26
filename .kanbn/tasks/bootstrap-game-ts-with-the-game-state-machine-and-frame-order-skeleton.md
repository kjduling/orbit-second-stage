---
tags:
  - feature
  - critical
  - phase-3-flight-input
progress: 0
created: 2026-12-25T03:18:47.827Z
updated: 2026-12-26T03:51:40.594Z
---

# Bootstrap Game.ts with the GameState machine and frame-order skeleton

**Why:** implementation_plan.md "Files → src/game/Game.ts" — the engine bootstrap, canvas ownership, main-loop wiring, and the GameState machine (spec §2.1). Right now src/Main.ts boots the engine and renders the starfield/sun demo; this ticket grows it into the real game loop that every later system plugs into.

**What:**
- `src/game/Game.ts`: owns engine + scene lifecycle (migrating responsibilities out of Main.ts — Main.ts becomes a thin bootstrap), canvas + resize handling, and the per-frame driver
- `GameState` enum co-located in Game.ts (coding standards §1 enum rule): Init=1, Normal=2, Dead1=3, Dead2=4, LoadGame=5, GetText=6 (spec §2.1). Note in JSDoc: Dead1/Dead2 are unreachable in single-player in the original (§25 item 9 — ported for parity, SP death bypasses them) and GetText is a dead enum value (§25 item 10) — keep both, documented
- Per-frame order skeleton (spec §2.2) with the steps that exist now wired and later steps as documented no-op seams: (1) STATE_INIT → universe construction, (2) DeltaTime — deltaT clamped to MAXDELTAT=0.1s, frozen at 0 while paused, absT accumulated, (3) DoNetwork (NullTransport no-op), (4) Keyboard, (5) JoyStick, (6) DoMouse, (7) MovePlanets, (8) UpdatePlayer, (9) MoveTargets, (10) MoveMissiles, (11) DoEvents, (12) render + HUD. Steps without implementations log a trace once and skip (debug-level "step skipped: not implemented yet" is fine — keep it cheap)
- FPS recomputed every 50 frames (fps = 50/elapsed) per §2.3
- Pause hook surface (§2.3): paused flag freezes deltaT; the p-key wiring lands in phase-8 but the flag + behavior must exist here
- Keep the existing starfield/sun/free-camera demo working through the new loop (UniverseBuilder integration comes from the phase-2 ticket)

**Read first:** docs/game_specification.md §2.1, §2.2, §2.3; implementation_plan.md "Files → Game.ts" + "Modified-from-original mappings"; existing src/Main.ts.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

## Sub-tasks

- [ ] Create src/game/Game.ts owning engine/scene lifecycle, canvas, resize; slim src/Main.ts to a thin bootstrap that constructs Game
- [ ] Define the GameState enum co-located in Game.ts with §2.1 values and the §25.9/§25.10 quirk notes (Dead1/Dead2 parity, GetText dead value)
- [ ] Implement the §2.2 frame-order driver: deltaT clamp (MAXDELTAT 0.1), absT accumulation, paused freeze, and ordered step invocation with documented no-op seams for not-yet-built systems
- [ ] Implement FPS recomputation every 50 frames per §2.3
- [ ] Implement the paused flag + deltaT freeze semantics (any-key-unpause input wiring is phase-8)
- [ ] Keep the starfield/sun/free-camera demo rendering through the new loop; verify no regression
- [ ] Add tests/game/Game.test.ts: state transitions, deltaT clamp behavior, pause freeze, FPS counter cadence (fake timers / injectable clock)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [blocks implement-the-world-entity-aggregate-with-the-spec-2-2-update-order](implement-the-world-entity-aggregate-with-the-spec-2-2-update-order.md)
- [blocks add-the-keyboard-controller-flight-keys](add-the-keyboard-controller-flight-keys.md)
- [blocks add-the-mouse-controller-pointer-lock-flight](add-the-mouse-controller-pointer-lock-flight.md)
- [blocks add-the-gamepad-controller-via-the-gamepad-api](add-the-gamepad-controller-via-the-gamepad-api.md)
- [blocks scaffold-hud-manager-with-the-advanced-dynamic-texture](scaffold-hud-manager-with-the-advanced-dynamic-texture.md)
- [blocks implement-pause-and-time-compression](implement-pause-and-time-compression.md)
- [blocks complete-the-section-2-2-frame-order-across-game-and-world](complete-the-section-2-2-frame-order-across-game-and-world.md)
- [blocks implement-the-xrworld-pivot-inverse-pose-camera-seam](implement-the-xrworld-pivot-inverse-pose-camera-seam.md)
- [blocks wire-the-player-follow-flight-camera-into-scene-factory](wire-the-player-follow-flight-camera-into-scene-factory.md)

## History

- type: created
  date: 2026-12-25T03:18:47.827Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
