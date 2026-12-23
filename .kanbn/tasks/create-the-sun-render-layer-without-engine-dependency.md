---
progress: 1
completeSubTasks: true
comment:
  author: Echo
  text: 'Done and self-verified. Ported the Sun from ../orbit-second-stage with zero engine imports: src/render/ISun.ts (contract) + src/render/Sun.ts (class + createSun factory + SUN_CONSTANTS, SUN_RADIUS_UNITS = 696000/6000 = 116 per planet.c:362). Render recipe intact: emissive-only sphere with 2k_sun.jpg, PointLight at Sol (intensity 3, range 30000 — covers compressed Neptune at 20833), GlowLayer intensity 1.5 restricted to the sun mesh via addIncludedOnlyMesh, and the spin folded into Sun.update(dt) (one rotation / 60 s, wrapped at 2π) since SpinComponent/GameObject are gone. Babylon 9 traps handled: side-effect sphereBuilder import, Materials/Textures/texture capital-T path. Wiring: Main.ts builds the sun and advances it per frame on engine.getDeltaTime(); preview camera moved to (0, 0, -600) — Kevin''s call — well outside the 116-unit radius, sun disc a comfortable ~22° facing +Z. Tests: tests/render/Sun.test.ts, 7 NullEngine integration tests ported from the example minus engine assertions (build/material/light/glow-restriction/spin-wrap/factory/dispose-idempotency/update-after-dispose). Gates: tsc --noEmit clean, 106/106 tests pass, coverage 98.9% stmts / 97.7% branches / 98.2% funcs / 99.4% lines vs 95% thresholds, vite build ok. Live browser smoke: sun renders textured with a glowing halo over the Tycho-2 starfield, spin proven live via canvas pixel-diff over 12 s (11,082 changed units — texture visibly moving), boot log shows "Sun: built" then "Engine started" on Babylon v9.40.0/WebGL2 with zero app errors. Note: the placeholder hemispheric light is still in place — the sun''s PointLight becomes the primary light when lit meshes (planets, ships) land, per the SceneFactory deferral comment.'
assigned: Echo
tags:
  - feature
  - high
created: 2026-12-23T16:15:53.790Z
updated: 2026-12-23T17:38:40.707Z
started: 2026-12-23T16:16:18.416Z
completed: 2026-12-23T17:38:40.707Z
---

# Create the Sun render layer without engine dependency

Port the Sun from ../orbit-second-stage (src/planets/Sun.ts) into this rewrite with ZERO imports from the dropped @orbit-second-stage/engine package (GameObject/SpinComponent are gone - Kevin, 2026-12-23). Follow this repo's render-layer conventions from the starfield ticket: ISun.ts interface (one-per-file rule), Sun.ts class + createSun(scene) factory, SUN_CONSTANTS with the planet.c:362 radius derivation (696000 km / KM_TO_UNITS1 6000 = 116 units), JSDoc on every file/symbol, Logger-only logging. Port the render recipe: textured emissive sphere (2k_sun.jpg, disableLighting), PointLight at Sol (range covers compressed Neptune), GlowLayer restricted to the sun mesh via addIncludedOnlyMesh, and slow Y-spin (one rotation / 60 s) folded into Sun.update(dt) since SpinComponent no longer exists. Wire into Main.ts (per-frame update) and move the preview camera start outside the sun's 116-unit radius so the browser visual gate can actually see it. Babylon 9 traps documented in the example apply: side-effect sphereBuilder import, Materials/Textures/texture capital-T path.

## Sub-tasks

- [x] Create src/render/ISun.ts contract and src/render/Sun.ts (class + createSun factory + SUN_CONSTANTS) porting the textured sphere, PointLight, GlowLayer, and spin without any engine imports
- [x] Wire Main.ts: create the sun and call sun.update(dt) per frame; move preview camera start outside the 116-unit sun radius
- [x] Add tests/render/Sun.test.ts (NullEngine integration: build, material/texture assignment, light, glow restriction, spin, dispose idempotency)
- [x] Verify gates: tsc --noEmit, vitest coverage >= 95% thresholds, vite build
- [x] Live browser smoke: sun renders textured with glow halo, spins slowly, no console errors
- [x] Verify that light range covers compressed Neptune (>= 25,000 units) and the glow layer is restricted to the sun mesh, matching ../orbit-second-stage behavior

## Comments

- author: Echo
  date: 2026-12-23T17:08:42.832Z
  Done and self-verified. Ported the Sun from ../orbit-second-stage with zero engine imports: src/render/ISun.ts (contract) + src/render/Sun.ts (class + createSun factory + SUN_CONSTANTS, SUN_RADIUS_UNITS = 696000/6000 = 116 per planet.c:362). Render recipe intact: emissive-only sphere with 2k_sun.jpg, PointLight at Sol (intensity 3, range 30000 — covers compressed Neptune at 20833), GlowLayer intensity 1.5 restricted to the sun mesh via addIncludedOnlyMesh, and the spin folded into Sun.update(dt) (one rotation / 60 s, wrapped at 2π) since SpinComponent/GameObject are gone. Babylon 9 traps handled: side-effect sphereBuilder import, Materials/Textures/texture capital-T path. Wiring: Main.ts builds the sun and advances it per frame on engine.getDeltaTime(); preview camera moved to (0, 0, -600) — Kevin's call — well outside the 116-unit radius, sun disc a comfortable ~22° facing +Z. Tests: tests/render/Sun.test.ts, 7 NullEngine integration tests ported from the example minus engine assertions (build/material/light/glow-restriction/spin-wrap/factory/dispose-idempotency/update-after-dispose). Gates: tsc --noEmit clean, 106/106 tests pass, coverage 98.9% stmts / 97.7% branches / 98.2% funcs / 99.4% lines vs 95% thresholds, vite build ok. Live browser smoke: sun renders textured with a glowing halo over the Tycho-2 starfield, spin proven live via canvas pixel-diff over 12 s (11,082 changed units — texture visibly moving), boot log shows "Sun: built" then "Engine started" on Babylon v9.40.0/WebGL2 with zero app errors. Note: the placeholder hemispheric light is still in place — the sun's PointLight becomes the primary light when lit meshes (planets, ships) land, per the SceneFactory deferral comment.

## History

- type: created
  date: 2026-12-23T16:15:53.790Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-23T16:16:18.416Z
  fromColumn: Backlog
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-23T17:06:06.792Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-23T17:06:06.816Z
  fromColumn: In Progress
  toColumn: In Review
  author: Kevin J. Duling
- type: moved
  date: 2026-12-23T17:38:40.707Z
  fromColumn: In Review
  toColumn: Done
  author: Kevin J. Duling
