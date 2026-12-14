# Implementation Plan — Phase 1.0: Quick Visual Prototype (Sun, Planets, Ship Wireframe)

**Ticket:** `phase-1-0-quick-visual-prototype-—-sun-planets-ship-wireframe-on-screen` (Ready column)
**Status:** PLANNED — awaiting approval
**Supersedes:** the Phase 0.19 Steamworks.js plan that previously occupied this file (completed; recorded in kanbn ticket `phase-0-19-integrate-steamworks-js-for-electron-lobby-sdr-overlay` and git commit `a1db22f`).

---

## 1. Overview

### 1.1 Goal

Get something visually interesting on screen *fast*: replace OrbitGameStage's black scene with a prototype solar system — glowing sun, eight colored planet spheres at compressed distances, a wireframe player ship, a point light at the sun, and 500 star points — viewed through an orbit-controllable ArcRotateCamera.

### 1.2 Context

- **Dependency satisfied:** Phase 1.1 (Done) gave us `src/Stages/OrbitGameStage.ts` — a black scene + `ArcRotateCamera('GameCamera', π/2, π/2, 10, origin)` created in `awake()`, rendered by `Main.onSceneCreated()`'s render loop.
- **Decision (Kevin, 2026-12-14):** the prototype is wired **directly into `OrbitGameStage`** — no debug flag, no separate stage. Solar system visible on every boot. Later phases (1.2 starfield, 1.3 sun, 1.4 ship model, 3.x planets) replace these placeholder meshes one by one; that's expected churn for a prototype ticket.
- **Ticket deviation (deliberate):** the ticket says "Unit Tests Required: N/A", but project rules require unit tests before a task is Done, and `src/**` sits inside the vitest coverage include. A lightweight `NullEngine` smoke test (same pattern as `tests/OrbitGameStage.test.ts`) proves the scene builds without throwing and contains the expected meshes/lights — cheap insurance, ~60 lines.
- **Scope boundary:** static layout only. No orbital motion (Phase 3.4), no textures (Phase 3.5), no LOD (Phase 3.2), no density-level starfield (Phase 1.2), no real ship model (Phase 1.4). This is "can I see the solar system in the browser" — visual gratification over correctness.

### 1.3 Key constraints from investigation

- **Babylon 9 narrow subpath imports:** the codebase imports `@babylonjs/core/<subpath>` (never the barrel) and relies on explicit side-effect imports where registration matters (see the long comments in `src/Main.ts` about `Loading/loadingScreen` and `Debug/debugLayer`). Every Babylon module used here needs its correct subpath import; primitive builders (`sphereBuilder`, `boxBuilder`) are side-effect registrations that must be imported explicitly or `MeshBuilder.CreateSphere` throws at runtime.
- **Camera control:** the current camera never calls `attachControl`, so "player can rotate camera around the scene" (ticket completion criterion) requires attaching input. Under `NullEngine` (tests) `scene.getRenderingCanvas()` returns `null`, so attachment must be guarded — otherwise tests break.
- **Existing tests stay green:** `tests/OrbitGameStage.test.ts` asserts black clear color, clean `start()`, and "no GameObjects by default". The prototype adds raw meshes/lights (not engine `GameObject`s), so all three assertions remain true; camera radius changes don't affect them.
- **Starfield without the particle system:** `PointsCloudSystem` drags scene-component side-effect imports; instead build one custom mesh from a 500-position `VertexData` and render it as points via `StandardMaterial.pointsCloud = true` + `pointSize`. Fewer moving parts, fully testable vertex count.

---

## 2. Types

All in `src/prototype/QuickScene.ts` (contract kept minimal — prototype):

```typescript
/** Static spec for one placeholder planet. Exported so tests can assert against it. */
export interface PlanetSpec {
  /** Display name; also used as mesh name prefix ("planet-earth"). */
  name: string;
  /** Diffuse color as hex string, e.g. '#3b82f6'. */
  colorHex: string;
  /** Compressed orbital distance from the sun (game units, NOT real AU). */
  distance: number;
  /** Sphere radius (game units, exaggerated for visibility). */
  radius: number;
}

/** The eight placeholder planets, Mercury → Neptune. Distances compressed for readability. */
export const PLANET_SPECS: readonly PlanetSpec[]; // exact table in §4.1

/** Tunable constants exported for tests + future phases. */
export const PROTOTYPE_CONSTANTS = {
  starCount: 500,
  sunRadius: 8,
  sunColorHex: '#ffcc33',
  shipPosition: { x: 0, y: 2, z: 16 }, // offset from origin so it doesn't intersect the sun
} as const;
```

Mesh naming convention (asserted by tests): `sun`, `planet-<name>` ×8, `ship`, `starfield`.

---

## 3. Files

| File                                       | Action     | Purpose                                                                                                                                      |
| ------------------------------------------ | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/prototype/QuickScene.ts`              | **Create** | Prototype scene builder: sun, planets, ship, point light, starfield. Exports `createQuickScene(scene)` + `PLANET_SPECS` + `PROTOTYPE_CONSTANTS`. |
| `src/Stages/OrbitGameStage.ts`             | **Edit**   | Call `createQuickScene(this.scene)` in `awake()`; widen camera radius to fit the layout; attach camera controls (guarded for NullEngine).      |
| `tests/prototype/QuickScene.test.ts`       | **Create** | NullEngine smoke test: scene builds without throwing; expected meshes, colors, light, and 500 star vertices exist.                             |
| `tests/OrbitGameStage.test.ts`             | **Edit**   | One new assertion: after `awake()`, the prototype meshes (`sun`, `ship`, `starfield`) exist in the scene. Existing assertions unchanged.       |

No files deleted or moved. No config changes (`vitest.config.ts` already covers `src/**` and `tests/**`; the new test lifts prototype coverage instead of dragging it down).

---

## 4. Functions & Classes

### 4.1 `src/prototype/QuickScene.ts` (new)

```typescript
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import '@babylonjs/core/Meshes/Builders/sphereBuilder';   // side-effect: CreateSphere registration
import '@babylonjs/core/Meshes/Builders/boxBuilder';      // side-effect: CreateBox registration
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Scene } from '@babylonjs/core/scene';

export function createQuickScene(scene: Scene): void;
```

Internal helpers (module-private, one responsibility each):

- `createSun(scene): Mesh` — `CreateSphere` radius 8; `StandardMaterial` with `emissiveColor` = sun yellow, `disableLighting = true` (self-glow, no light needed). Named `sun`.
- `createPlanets(scene): Mesh[]` — loops `PLANET_SPECS`; each gets a sphere at `(distance, 0, 0)` rotated around Y by an evenly spread angle (planets never overlap on one line); material = diffuse color + small emissive tint (≈15% of diffuse) so night sides aren't pitch black. Named `planet-<name>`.
- `createShip(scene): Mesh` — `CreateBox` (1 × 0.5 × 2, elongated along +Z = forward) at `PROTOTYPE_CONSTANTS.shipPosition`; `StandardMaterial.wireframe = true`, white emissive so it reads against space. Named `ship`.
- `createSunLight(scene): PointLight` — `PointLight('sunLight', origin)`; intensity high enough to reach Neptune at 150 units (Babylon point lights attenuate; set `range` generously or `intensityMode` accordingly — tuned during browser verification).
- `createStarfield(scene): Mesh` — deterministic pseudo-random positions (seeded LCG, no `Math.random`, so tests are stable) in a spherical shell radius 400–600 around origin; one `Mesh` from `VertexData` (positions only, 500 vertices); material with `pointsCloud = true`, `pointSize = 2`, emissive white, `disableLighting = true`. Named `starfield`.

`PLANET_SPECS` table (compressed distances — real AU ratios would put Neptune 30× farther than Mercury and read as empty space):

| Planet  | colorHex | distance | radius |
| ------- | -------- | -------- | ------ |
| Mercury | `#9c8e7e` | 20  | 0.8 |
| Venus   | `#e6c229` | 30  | 1.4 |
| Earth   | `#3b82f6` | 42  | 1.5 |
| Mars    | `#d14f2a` | 55  | 1.1 |
| Jupiter | `#d8ca9d` | 80  | 4.5 |
| Saturn  | `#e3d9b0` | 105 | 3.8 |
| Uranus  | `#7de3f4` | 130 | 2.6 |
| Neptune | `#4b70dd` | 150 | 2.5 |

Exact numbers are starting points; final tuning happens at the browser-verification gate (§6 step 5).

### 4.2 `src/Stages/OrbitGameStage.ts` (modified)

In `awake()`, after scene creation:

```typescript
createQuickScene(this.scene);
```

Camera changes (same constructor call, updated params):

- `radius`: `10` → `180` (frames the Neptune ring at 150 with margin).
- Add `lowerRadiusLimit = 20`, `upperRadiusLimit = 500` so zooming stays useful.
- Attach input for the ticket's "player can rotate camera" criterion, guarded for NullEngine:

```typescript
const canvas = this.scene.getRenderingCanvas();
if (canvas) camera.attachControl(canvas, true);
```

Everything else (clear color, class shape, lifecycle) is untouched. No new imports beyond `createQuickScene`.

### 4.3 Removed functions

None. No classes are removed; `OrbitGameStage` keeps its inheritance from `Stage` and its public surface.

---

## 5. Dependencies

**None.** Everything needed (`@babylonjs/core` 9.x, vitest, NullEngine) is already in the project. No new packages, no version changes, no config updates.

---

## 6. Testing

### 6.1 `tests/prototype/QuickScene.test.ts` (new)

Follows `tests/OrbitGameStage.test.ts`: `NullEngine` + real `Scene`, no mocks — Babylon's NullEngine runs mesh/material construction headlessly.

- `createQuickScene()` does not throw on a fresh scene.
- Sun exists, is a sphere mesh named `sun`, material has non-black `emissiveColor` and `disableLighting === true`.
- Exactly 8 meshes named `planet-<name>` for every `PLANET_SPECS` entry; each material's `diffuseColor` matches `Color3.FromHexString(spec.colorHex)`.
- Planet distances match specs (position length ≈ `spec.distance`).
- Ship mesh exists at `PROTOTYPE_CONSTANTS.shipPosition`; material `wireframe === true`.
- A `PointLight` named `sunLight` exists at the origin.
- Starfield mesh exists with exactly `starCount` (500) vertices in its position data; determinism: two scenes produce identical first-star positions (seeded LCG).

### 6.2 `tests/OrbitGameStage.test.ts` (modified)

- New test: after `awake()`, scene contains meshes named `sun`, `ship`, `starfield` and 8 `planet-*` meshes.
- Existing three tests unchanged and expected to pass as-is (meshes are not `GameObject`s; clear color untouched).

### 6.3 Gates

- `npm run lint && npm run test:run` green (project standard; global coverage-threshold failure is pre-existing per Phase 0.19 §11 notes — the new test keeps `QuickScene.ts` itself well covered regardless).
- `tsc -b tsconfig.build.json` clean.
- **Manual visual gate (Kevin):** `npm run dev` → solar system visible, ship wireframe near center, drag to orbit / scroll to zoom. This is the ticket's actual completion criterion; unit tests only prove it builds.

---

## 7. Implementation Order

1. **Ticket hygiene:** move `phase-1-0-...` to In Progress, assign Echo, note the "tests: N/A → smoke test added" deviation in a comment.
2. **`src/prototype/QuickScene.ts`:** types + constants + helpers + `createQuickScene`. *Gate: `tsc` clean.*
3. **Wire into `OrbitGameStage`:** call + camera radius/limits + guarded `attachControl`. *Gate: existing OrbitGameStage tests still pass.*
4. **Tests:** `tests/prototype/QuickScene.test.ts` + OrbitGameStage assertion. *Gate: `npm run lint && npm run test:run` green.*
5. **Browser verification (Kevin):** `npm run dev`, confirm layout, tune distances/intensities if the first pass looks off, screenshot-worthy. *Gate: ticket completion criterion met.*
6. **Close out:** check all subtasks on the ticket, move to Done with a summary comment.

---

## 8. Risks & Notes

| Risk                                                        | Mitigation                                                                                          |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Babylon 9 side-effect imports missed → runtime throw in browser but green in tests | NullEngine test actually constructs every mesh type used, so missing builder registrations fail CI too. |
| `attachControl` breaks under NullEngine                     | Guarded on `getRenderingCanvas()`; test environment exercises the null path deliberately.            |
| Point light attenuation makes outer planets black           | Emissive floor (~15%) on planet materials guarantees visibility; intensity tuned at the visual gate.  |
| Prototype meshes become throwaway when Phases 1.2–3.x land  | Accepted by design — ticket is explicitly a prototype; `PLANET_SPECS` gives Phase 3.1 a data seed.    |
| Ship inside the sun (both "at origin")                      | Ship offset to `(0, 2, 16)` per `PROTOTYPE_CONSTANTS`; sun stays at world origin as system center.    |

## 9. Out of Scope (explicitly deferred)

- Orbital motion / theta updates → Phase 3.4
- Planet textures → Phase 3.5; LOD rendering → Phase 3.2; rings → Phase 3.3
- 65K-star two-density starfield → Phase 1.2; production sun mesh/light rig → Phase 1.3
- Real ship GLB model → Phase 1.4; camera lock modes → Phases 1.6–1.7