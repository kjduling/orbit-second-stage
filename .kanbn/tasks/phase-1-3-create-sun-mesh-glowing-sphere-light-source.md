---
created: 2026-11-24T03:29:16.075Z
updated: 2026-12-17T02:50:16.433Z
assigned: Echo
progress: 1
tags:
  - 'type:feature'
  - 'phase:1'
  - 'area:scene'
  - 'priority:high'
started: 2026-12-16T22:53:48.059Z
completed: 2026-12-17T02:50:16.433Z
---

# Phase 1.3: Create Sun mesh (glowing sphere, light source)

**Task ID:** 1.3
**Phase:** 1 — Eye Candy (Starfield + Ship)
**Dependencies:** Phase 1.1 (BabylonJS scene initialized)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §6 (Planets & Solar System — Sun as center, light source)
- Consult `design/implementation_plan.md` §5.1 task 1.3 — Sun mesh deliverable
- Consult `design/gap_analysis.md` §2.4 (Original Asset Pipeline — BabylonJS native formats)

---

**Objective:**
Create a glowing sun sphere at the origin of the solar system. The sun serves as both a visual landmark and the primary light source for the scene. Uses BabylonJS standard material with emissive glow.

**Deliverables:**
- Sun mesh: glowing sphere at (0, 0, 0)
- Point light attached to sun for scene illumination

**Subtasks:**
- [x] Create sphere mesh at origin with radius 116 game units (696,000 km / KM_TO_UNITS1=6000 — the ticket's original "~500" was a stale spec that collided with planet distances and the starfield shell; see Echo's 2026-12-16 comment)
- [x] Apply StandardMaterial with emissive color (white emissive × sun texture supplies the yellow-orange; GlowLayer adds the bloom halo)
- [x] Add emissive texture for realistic sun appearance (public/textures/2k_sun.jpg)
- [x] Create BabylonJS PointLight attached to sun position
- [x] Set light intensity and range appropriately (intensity 3, range 30,000 — covers compressed Neptune at 20,833)
- [ ] Verify sun visible from any camera position (pending Kevin's browser visual gate)

**Unit Tests Required:** N/A (visual element tested via manual inspection in Phase 1)

**Completion Criteria:** Glowing sun sphere visible at origin with point light illuminating the scene.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (sun renders and lights scene) and sad path (light not attached, wrong position) tests must pass.**

## Sub-tasks

- [x] Create sphere mesh at origin with appropriate radius (116 units via SolarScale)
- [x] Apply StandardMaterial with emissive yellow-orange glow (white emissive × 2k_sun.jpg + GlowLayer bloom)
- [x] Add emissive texture for realistic sun appearance
- [x] Create PointLight attached to sun position
- [x] Verify sun visible from any camera position (pending Kevin's browser visual gate)

## Relations

- [depends-on phase-1-1-initialize-babylon-js-scene](phase-1-1-initialize-babylon-js-scene.md)

## Comments

- author: Echo
  date: 2026-12-16T22:57:32.292Z
  Planning decisions recorded 2026-12-16 (full plan in implementation_plan.md at repo root):
  
  1. SCALE — the subtask text "radius ~500 game units" is a stale/incorrect spec: it collides with planet distances (20–150), the starfield shell radius (500), and the camera upperRadiusLimit (500). Corrected to the original game's scale, ported from ~/Dev/orbit/src/orbit.h:911-912 + planet.c:362-636: radii = km/6000 (Sun radius 696,000 km → 116 units), distances = (millions of km)/0.006 with the original's compressed table (Earth orbit 2,493u, Neptune 20,833u). Kevin chose this semi-realistic scheme over keeping prototype-compressed or true-scale.
  
  2. TEXTURE + BRIGHTNESS — sun uses public/textures/2k_sun.jpg as emissiveTexture (8k rejected as oversized), StandardMaterial disableLighting + white emissive, plus a GlowLayer (includedOnlyMeshes=[sun] so prototype planets' 15% emissive floor doesn't bloom) for the bright halo. The original drew the sun flat/untextured (planet.c:204-247); we're upgrading per Kevin.
  
  3. QUICKSCENE IS THROWAWAY — per Kevin, QuickScene was Phase 1.0 eye-candy only and won't be kept. This ticket follows the Phase 1.2 pattern: placeholder sun/light come OUT of QuickScene.ts into production src/planets/Sun.ts; PLANET_SPECS distances rescale to the compressed table so the scene stays coherent until Phase 3.2 replaces planets entirely.
  
  4. CAMERA FIXES forced by new scale: upperRadiusLimit 500→25,000; lowerRadiusLimit 20→130 (outside sun surface); initial radius 180→~400; explicit maxZ=200,000 (Babylon default 10,000 clips Neptune at 20,833).
  
  Interstellar-travel research from this discussion parked in design/interstellar_travel_design_notes.md + spike ticket (out of scope here).
- author: Echo
  date: 2026-12-17T00:23:49.453Z
  Code complete 2026-12-16 — all gates green, awaiting browser visual gate.
  
  Delivered:
  - src/planets/SolarScale.ts — km↔units scale ported from the original C source (orbit.h:911-912, planet.c tables); real + compressed distance modes; 100% coverage
  - src/planets/Sun.ts — ISun/Sun/createSun: 116-unit sphere, emissiveTexture 2k_sun.jpg, GlowLayer bloom (includedOnlyMeshes=[sun] so prototype planets' emissive floor doesn't bloom), PointLight (intensity 3, range 30,000); idempotent create/dispose; 100% coverage
  - QuickScene.ts — placeholder sun/light removed (Phase 1.2 pattern); PLANET_SPECS distances now derive from SolarScale compressed table; ship moved z=16→200 (was inside the new 116-unit sun)
  - OrbitGameStage.ts — creates/disposes the real Sun; camera: radius 400, limits 130–25,000, maxZ 200,000 (Babylon default 10,000 clips Neptune at 20,833)
  - Tests: tests/planets/solar-scale.test.ts + tests/planets/sun.test.ts (happy+sad paths per ticket mandate); QuickScene/OrbitGameStage tests updated
  
  Gates: npm run lint 0 errors · tsc -b clean · 332/332 tests pass (was 303) · new modules 100% stmts/branch/funcs/lines.
  
  Babylon 9 gotchas hit & fixed: Texture moved to Materials/Textures/texture (capital T); Scene.getEffectLayerByName doesn't exist (use scene.effectLayers); EffectLayer has no isDisposed().
  
  Remaining: Kevin's visual gate — npm run dev, confirm bright textured glowing sun at origin, planets lit on day sides, Neptune not depth-clipped at full zoom-out, texture loads in Electron build. Then move to Done.
- author: Echo
  date: 2026-12-17T01:35:58.316Z
  Fix 2026-12-17 (Kevin caught it via IDE diagnostics): Babylon 9 replaced GlowLayer's includedOnlyMeshes array property with addIncludedOnlyMesh() — Sun.ts now uses the method, and the test asserts inclusion via the wrapped ThinGlowLayer's internal _includedOnlyMeshes (uniqueId-keyed; no public query API — hasMesh only checks rendering groups).
  
  Gate lesson recorded for future phases: `tsc -b tsconfig.build.json` is a solution config covering ONLY packages/engine + packages/logger — it does NOT typecheck root src/ or tests/. The real root gate is plain `tsc` (tsconfig.json, noEmit), which npm run build already runs. Phase 1.3 gates re-verified with it: root tsc clean, eslint 0 errors, 332/332 tests pass.

## History

- type: created
  date: 2026-11-24T03:29:16.075Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-09T19:00:30.663Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: moved
  date: 2026-12-16T22:53:48.059Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-17T02:50:16.421Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-17T02:50:16.433Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
