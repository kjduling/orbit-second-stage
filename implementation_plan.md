# Implementation Plan — Phase 1.2: Starfield (65K+ stars, two density levels)

**Ticket:** `phase-1-2-implement-starfield-65-k-stars-two-density-levels` (Ready column)
**Status:** DONE — all code gates green (303 tests, 0 lint errors, tsc clean, Starfield.ts coverage 98.5% lines / 94.1% branches) and Kevin's browser visual gate passed 2026-12-15: stars visible; noted as tiny/faint (uniform pointSize=2 + 0.2 brightness floor), deferred to ticket `phase-9-10-polish-starfield-rendering-…` with feedback recorded there
**Supersedes:** the Phase 1.0 plan that previously occupied this file (completed 2026-12-14; ticket in Done, code in `src/prototype/QuickScene.ts`).

---

## 1. Overview

### 1.1 Goal

Replace the prototype's 500-point placeholder starfield with a production starfield: **71,644 real stars** (Tycho-2 catalog subset, Vt ≤ 8.5) rendered as colored points with magnitude→brightness mapping, two density levels (**dense = all ~71.6K**, **sparse = brightest ~6.5K via magnitude filter**), behind-camera culling, and camera-follow — delivered as `src/planets/Starfield.ts` behind an `IStarfield` interface.

### 1.2 Context & decisions (investigated 2026-12-15)

- **Data source — RESOLVED (Kevin's call + verification):** the GDD's "Raul Alonso's ssystem stellar database" is **not publicly available** (GitHub search: 0 results; this closes the open question in `design/gap_analysis.md` §4.6). Kevin chose a **real catalog file**: we bundle a **Tycho-2 subset** (VizieR I/259) filtered to Vt ≤ 8.5.
  - **Verified live against the VizieR CfA Harvard mirror** (`https://vizier.cfa.harvard.edu/viz-bin/asu-tsv` — the CDS Strasbourg main site is degraded by a cybersecurity incident as of Nov 2026; mirrors are listed on the VizieR home page):
    - Tycho-2 total: **2,558,697 stars**
    - Vt ≤ 8.5 → **71,644 stars** (satisfies "65K+")
    - Vt ≤ 8.0 → 42,101 (too few); cumulative counts: Vt ≤ 6.0 → 4,659; Vt ≤ 6.5 → 8,099
  - Catalog columns used: `RAJ2000`, `DEJ2000`, `VTmag`. Correct query source is `-source=I/259` (the bare catalog id — `I/259/tycho2` returns "Table does not exist").
- **Sparse density = magnitude filter, NOT row subsampling (Kevin's call):** instead of reading every Nth row, sparse mode keeps only stars brighter than a cutoff magnitude (~Vt ≤ 6.35 → ≈6,500 stars; the generator script computes the exact cutoff). This matches the original game's intent (fewer, brighter stars) and falls out naturally from sorting.
- **Depth sorting "brightest last":** stars are stored sorted by magnitude **descending** (dimmest first → brightest last in draw order). Points render in index-buffer order, so this is free — and it makes the sparse set a **contiguous suffix** of the array (dense = whole buffer, sparse = tail), so `setDensity` is just an index-range change.
- **Rendering approach — verified in Babylon 9 source:** a raw custom `Mesh` with `VertexData.colors` + `StandardMaterial { pointsCloud = true, disableLighting = true, emissiveColor = white }` gives per-star colors: `node_modules/@babylonjs/core/Shaders/default.fragment.js` line 266 computes `finalDiffuse = clamp(diffuseBase*diffuseColor + emissiveColor + vAmbientColor, 0, 1) * baseColor.rgb`, and `baseColor.rgb *= vColor.rgb` (line 141) — vertex colors multiply into the emissive-only path. **No `PointsCloudSystem` needed** (it lives at `@babylonjs/core/Particles/pointsCloudSystem` and would fight us over index-buffer control); a raw mesh keeps full control over ordering and culling, matching the pattern already proven in `QuickScene.ts`.
- **Catalog loading = Vite `?raw` import:** `import catalogRaw from '../../data/starfield/stars.csv?raw'` bundles the ~1.7 MB CSV text into the JS bundle — works identically in web (`vite dev/build`), Electron (`file://` — no fetch-path issues), and vitest (vite-node handles `?raw`). Typed by `vite/client`, already referenced in `src/vite-env.d.ts`. Parsing happens once at startup (~71K line split ≈ few ms).
- **Culling = index-buffer updates:** stars live on a skybox shell centered on the camera (`updateCamera` re-centers → "infinite distance"). Each camera change, a pure function computes which star directions fall inside a generous view cone (camera FOV + margin) and the mesh's index buffer is updated to draw only those. Points render in index order, preserving brightest-last. ~71K dot products per camera *change* (throttled by epsilon) is trivial CPU cost.
- **Integration:** Phase 1.0 always intended this swap (old plan §9: "65K-star two-density starfield → Phase 1.2"). `createStarfield()` comes out of `QuickScene.ts`; `OrbitGameStage` creates the real starfield and drives `updateCamera` through the existing `Stage.setUpdateCallback()` hook (`packages/engine/src/Stage.ts` / wired by `StageManager` via `scene.onBeforeRenderObservable`).
- **Y-up mapping:** Babylon is Y-up (gap_analysis §3.5); equatorial (RA, Dec) maps to a Y-up unit sphere — Dec → latitude, RA → longitude around Y.

### 1.3 Scope boundary

Density *switching UI* (settings menu / the original `starfield` pref 0=sparse/2=dense) is **out of scope** — this ticket delivers the `setDensity()` API; the settings phase wires it up. Default density: `'dense'`. No textures, no per-star point sizes (see §8 limitations), no real stellar colors (B–V indexing is a later polish item — task 9.10 "Polish starfield rendering" already exists for that).

---

## 2. Types

All in `src/planets/Starfield.ts`:

```typescript
/** Density level for the starfield (original game: starfield pref 0=sparse, 2=dense). */
export type StarDensity = 'sparse' | 'dense';

/** One catalog star. Magnitude is apparent visual magnitude (smaller = brighter). */
export interface StarRecord {
  /** Right ascension, degrees [0, 360), J2000. */
  raDeg: number;
  /** Declination, degrees [-90, 90], J2000. */
  decDeg: number;
  /** Apparent visual magnitude, clamped to [MAG_MIN, MAG_MAX] on parse. */
  magnitude: number;
}

/** Public contract (design/implementation_plan_v1.md §5.2 + dispose/count for lifecycle & tests). */
export interface IStarfield {
  /** Build the star mesh + material into the scene and apply the initial density. */
  create(scene: Scene): void;
  /** Switch between sparse (brightest ~6.5K) and dense (all ~71.6K) stars. */
  setDensity(density: StarDensity): void;
  /** Re-center the shell on the camera and refresh frustum culling. Call per frame. */
  updateCamera(camera: Camera): void;
  /** Number of candidate stars for the current density (before culling). */
  readonly starCount: number;
  dispose(): void;
}

/** Tunable constants, exported for tests. Values from generator run (see §3). */
export const STARFIELD_CONSTANTS = {
  /** Catalog magnitude ceiling — dense set is Vt ≤ this. */
  denseMagnitudeMax: 8.5,
  /** Sparse cutoff — stars brighter than this are kept in sparse mode (~6.5K). */
  sparseMagnitudeMax: 6.35, // exact value emitted by the generator script
  /** Magnitude clamp range for invalid input (sad-path requirement). */
  magnitudeMin: 0,
  magnitudeMax: 8.5,
  /** Radius of the skybox shell the star directions are projected onto (game units). */
  shellRadius: 500,
  /** GL point size (uniform — brightness is carried by vertex color, §4.2). */
  pointSize: 2,
  /** Extra cone half-angle (radians) added to camera FOV before culling, to avoid edge popping. */
  cullMarginRad: Math.PI / 12, // 15°
} as const;
```

Mesh naming convention (asserted by tests): `starfield` (same name the prototype used — `tests/OrbitGameStage.test.ts`'s existence assertion keeps passing), material `starfieldMaterial`.

---

## 3. Files

| File                                 | Action     | Purpose                                                                                                                                                                                                                                                    |
| ------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/generate-star-catalog.mjs`  | **Create** | One-time dev script: downloads Tycho-2 (RAJ2000, DEJ2000, VTmag) from the VizieR CfA mirror, filters Vt ≤ 8.5, computes the sparse cutoff (~6.5K brightest), writes `data/starfield/stars.csv` with a provenance header. Re-runnable; output is committed. |
| `data/starfield/stars.csv`           | **Create** | Committed catalog: ~71,644 rows, `ra_deg,dec_deg,vtmag`, `#` comment header (source, retrieval date, cutoffs). ~1.7 MB.                                                                                                                                    |
| `src/planets/Starfield.ts`           | **Create** | `IStarfield`, parser, magnitude→color/brightness mapping, culling math, `Starfield` class + `createStarfield()` factory. Ticket deliverable.                                                                                                               |
| `tests/planets/starfield.test.ts`    | **Create** | Ticket deliverable: happy + sad paths per §6, ≥90% coverage of `src/planets/**`.                                                                                                                                                                           |
| `src/prototype/QuickScene.ts`        | **Edit**   | Remove `createStarfield()`, `STARFIELD_SEED`, and the `starCount`/`starShellMin`/`starShellMax` constants (Phase 1.2 replaces the placeholder by design).                                                                                                  |
| `tests/prototype/QuickScene.test.ts` | **Edit**   | Remove the three starfield tests ("exactly starCount points", "shell radii", "deterministic"); keep the rest untouched.                                                                                                                                    |
| `src/Stages/OrbitGameStage.ts`       | **Edit**   | Create the real starfield after `createQuickScene()`; drive `updateCamera(camera)` via `this.setUpdateCallback(...)` (existing engine hook).                                                                                                               |
| `tests/OrbitGameStage.test.ts`       | **Edit**   | Extend the prototype-scene test: `starfield` mesh exists with ~71,644 vertices (dense default) instead of relying on the 500-point placeholder.                                                                                                            |

No files deleted. No new npm packages. No config changes (`vitest.config.ts` already includes `tests/**` and covers `src/**`; `scripts/**` is in coverage include but `.mjs` scripts aren't imported by tests — same situation as existing `scripts/*.mjs`, acceptable).

---

## 4. Functions & Classes

### 4.1 `scripts/generate-star-catalog.mjs` (new)

- Fetches `https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=I/259&-out.max=9999999&-out=RAJ2000,DEJ2000,VTmag` (single request; CDS main site is down — mirror is documented on the VizieR home page; script comments record fallback mirrors: IDIA, NAOJ, China-VO).
- Skips `#` comment lines; filters `VTmag ≤ 8.5`; drops rows with non-numeric fields.
- Computes `sparseMagnitudeMax`: the smallest 0.05-magnitude grid value whose cumulative count ≥ 6,500 (from verified data: between 6.0→4,659 and 6.5→8,099, expected ≈6.35).
- Writes `data/starfield/stars.csv`: `#` provenance header (source catalog, mirror URL, retrieval date, row count, cutoffs) then `ra_deg,dec_deg,vtmag` rows sorted by magnitude **descending** (dimmest first — the runtime sort invariant is baked into the file so the parser stays a simple pass-through).
- Prints a summary (total rows, sparse count, cutoff) and exits non-zero on fetch/parse failure.

### 4.2 `src/planets/Starfield.ts` (new)

Imports follow the codebase's narrow-subpath convention:

```typescript
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import type { Scene } from '@babylonjs/core/scene';
import catalogRaw from '../../data/starfield/stars.csv?raw';
```

**Pure functions (module exports — all unit-testable headlessly):**

- `parseStarCatalog(raw: string): StarRecord[]`
  Splits lines, skips `#` comments and blanks, parses three floats. Rows with unparseable RA/Dec are skipped; **invalid magnitudes are clamped** to `[magnitudeMin, magnitudeMax]` (ticket sad path). Does *not* sort (input file is pre-sorted; sorting lives in the class so test fixtures control order).
- `raDecToUnitVector(raDeg: number, decDeg: number): [number, number, number]`
  Y-up equatorial→Cartesian: `y = sin(dec)`, `x = cos(dec)·cos(ra)`, `z = cos(dec)·sin(ra)` (sign conventions chosen so the map is a rotation, not a reflection).
- `magnitudeToBrightness(magnitude, minMagnitude, maxMagnitude): number` / `magnitudeToColor(magnitude, minMagnitude, maxMagnitude): Color3`
  **Implementation deviation (improvement):** normalization uses the loaded catalog's ACTUAL brightest/dimmest magnitudes, not fixed `[0, 8.5]` bounds — the real Tycho-2 subset tops out at Vt 1.905 (Sirius isn't in it), so a fixed range would leave no star pure white and break the ticket's RGB(1,1,1) assertion. `t = clamp((mag − minMag)/(maxMag − minMag), 0, 1)`; brightness `1 − 0.8·t` (0.2 floor so faint stars stay visible); color `(1, 1−0.5t, 1−0.7t) × brightness`. Brightest ⇒ exactly `(1, 1, 1)`; dimmest ⇒ `(0.2, 0.1, 0.06)` — reddish ✓. Degenerate ranges (all-equal magnitudes) normalize to t=0.
- `computeVisibleStarIndices(directions: Float32Array, forward: Vector3, cosLimit: number): Uint32Array`
  Returns indices where `dot(unitDir, forward) ≥ cosLimit`, **in array order** (preserves brightest-last). If `cosLimit ≤ -1` (FOV ≥ 180°), returns all indices. Pure — the culling test drives this directly plus one integration assertion on the mesh index buffer.

**Class `Starfield implements IStarfield`:**

- `constructor(stars: StarRecord[] = parseStarCatalog(catalogRaw))` — injectable for tests (empty-data sad path passes `[]`).
- Private state: sorted-by-magnitude-descending record array, unit-direction `Float32Array`, per-star `Color4` array, the `Mesh`, current density, sparse suffix start index (`firstSparseIndex` = first index with `mag ≤ sparseMagnitudeMax`; sparse range is `[firstSparseIndex, N)`), last-applied camera forward/position for epsilon throttling.
- `create(scene)`: builds one `Mesh('starfield')` — positions = unit directions × `shellRadius`, colors = `magnitudeToColor` per star; `VertexData.applyToMesh`; material `StandardMaterial('starfieldMaterial')` with `pointsCloud = true`, `pointSize`, `emissiveColor = white`, `disableLighting = true`. Applies initial density (`'dense'`). **Empty-data guard:** with zero stars, still creates the mesh with empty position/color arrays and an empty index buffer — must not throw (sad path).
- `setDensity(density)`: stores the mode; recomputes the candidate index range (dense = `[0, N)`, sparse = `[firstSparseIndex, N)`); re-applies culling with the last known camera forward (or all candidates if `updateCamera` hasn't run yet).
- `updateCamera(camera)`: sets `mesh.position = camera.position` (skybox follow); computes `forward = camera.getForwardRay().direction`; `cosLimit = cos(min(camera.fov, π)/2 + cullMarginRad)` clamped to `[-1, 1]`; skips the index-buffer rebuild when position moved < 0.01 and forward changed < 0.001 (throttle); otherwise writes `computeVisibleStarIndices(...)` restricted to the current density range via `mesh.setIndicesBuffer(...)`.
- `get starCount()`: candidate count for current density (test hook for "density switch updates star count").
- `dispose()`: disposes mesh + material.

**Factory (design doc §7 signature, adapted):** `export function createStarfield(scene: Scene, stars?: StarRecord[]): IStarfield` — constructs, calls `create(scene)`, returns the instance.

### 4.3 `src/Stages/OrbitGameStage.ts` (modified)

**Implementation deviation:** `setUpdateCallback()` is NOT usable here — `StageManager.setActiveStage` overwrites it with its own render-loop callback (`packages/engine/src/StageManager.ts:250`) for detach bookkeeping. The engine-sanctioned extension point is overriding **`lateUpdate(dt)`**, which `StageManager.runStageFrame` calls every frame (earlyUpdate → update → lateUpdate):

```typescript
public async lateUpdate(dt: number): Promise<void> {
  await super.lateUpdate(dt);
  if (this.starfield && this.camera) this.starfield.updateCamera(this.camera);
}
```

After `createQuickScene(this.scene)`, `awake()` creates the starfield, stores the camera, and calls `updateCamera` once so the initial index buffer reflects the starting view. `dispose()` disposes the starfield before the base class tears down the scene.

### 4.4 Removed functions

- `createStarfield(scene)` from `src/prototype/QuickScene.ts` (private helper) — replaced by the real implementation; its 500-point placeholder and related constants go with it. No external callers (only `createQuickScene` used it).

---

## 5. Dependencies

**None new.** `@babylonjs/core` 9.x, vitest, NullEngine, Vite `?raw` (typed via existing `vite/client` reference in `src/vite-env.d.ts`) are all in place. The catalog CSV is generated once by a plain-Node script (no deps — uses global `fetch`, Node ≥ 20 per `engines`).

**Bundle-size note:** the ~1.7 MB CSV rides inside the JS bundle via `?raw`. Acceptable for a game bundle; Vite may emit its chunk-size warning — noted, not suppressed. If it ever hurts, the fallback is a compact binary encoding (out of scope).

---

## 6. Testing

### 6.1 `tests/planets/starfield.test.ts` (new) — ticket matrix

NullEngine + real `Scene`/`ArcRotateCamera`, no mocks (same pattern as `tests/prototype/QuickScene.test.ts`). Fixture catalogs are small inline strings for parser tests; count/color tests use the real bundled catalog.

**Happy paths:**

- Dense mode: mesh exists, position-data vertex count ≥ 65,000 (actual: 71,644); `starCount` matches parsed catalog length.
- Sparse mode: `setDensity('sparse')` → candidate range ≈ 6,500 (assert within ±5% and that every sparse star has `magnitude ≤ sparseMagnitudeMax`; sparse stars are a subset of dense).
- Brightest star's vertex color is `(1, 1, 1)`; dimmest star's color is reddish (`r > g` and `r > b`).
- Brightness is monotonic: sorting stars by magnitude gives non-increasing brightness (spot-check via `magnitudeToBrightness`).
- Culling: with a camera looking down −Z (ArcRotateCamera alpha/beta set explicitly), `computeVisibleStarIndices` excludes stars with `dot(dir, forward) < cosLimit`; the mesh index buffer after `updateCamera` contains only those; roughly half the sky is culled for a default FOV.
- Depth order: index buffer values are ascending (dimmest-first storage ⇒ brightest drawn last).
- Density switch updates counts correctly (dense → sparse → dense round-trip restores the full count).
- Parser: fixture CSV with comments/blank lines parses to expected records; row order preserved.

**Sad paths:**

- Empty catalog (`new Starfield([])`): `create()` doesn't throw; mesh exists with 0 vertices; `updateCamera` and `setDensity` are no-ops without crashing.
- Invalid magnitudes: fixture rows with `mag = 99`, `mag = -5`, `mag = NaN` → clamped to `[magnitudeMin, magnitudeMax]` (NaN row skipped or clamped — implementation picks clamp-for-numeric-out-of-range, skip-for-unparseable; test asserts the documented behavior).
- Camera at origin: `updateCamera` with an ArcRotateCamera positioned at origin still produces a valid index buffer (no NaNs, count > 0 in dense mode).

### 6.2 Existing test edits

- `tests/prototype/QuickScene.test.ts`: delete the three starfield tests; everything else unchanged.
- `tests/OrbitGameStage.test.ts`: the `starfield` mesh-name assertion stays valid (real starfield reuses the name); add vertex-count ≥ 65,000 to prove the real catalog replaced the placeholder.

### 6.3 Gates

- `npm run lint && npm run test:run` green; `tsc -b tsconfig.build.json` clean.
- Coverage ≥90% on `src/planets/**` (all logic is pure functions + thin Babylon glue — comfortably achievable; global threshold failures remain pre-existing per prior phase notes).
- **Manual visual gate (Kevin):** `npm run dev` → dense starfield visible from any camera angle; toggle `setDensity('sparse')` from the browser console; orbit/zoom shows no culling pops at screen edges.

---

## 7. Implementation Order

1. **Ticket hygiene:** move ticket to In Progress, reassign Qwen → Echo, comment recording the data-source decision (Tycho-2 via VizieR mirror; ssystem DB not public — resolves gap_analysis §4.6) and Kevin's magnitude-filter density design.
2. **Generator:** `scripts/generate-star-catalog.mjs` → run it → commit `data/starfield/stars.csv`; record the emitted `sparseMagnitudeMax` in the plan/constants. *Gate: row count ≈71,644, sparse count ≈6,500.*
3. **`src/planets/Starfield.ts`:** types → pure functions → class → factory. *Gate: `tsc` clean.*
4. **`tests/planets/starfield.test.ts`:** full ticket matrix (§6.1). *Gate: green, ≥90% coverage on the module.*
5. **Prototype cleanup:** strip placeholder starfield from `QuickScene.ts` + its tests. *Gate: prototype tests green.*
6. **Wire into `OrbitGameStage`:** factory call + `setUpdateCallback` + initial `updateCamera`; update stage test. *Gate: all suites green.*
7. **Browser verification (Kevin):** visual gate per §6.3; tune `pointSize`/brightness floor/cull margin if the first pass looks off.
8. **Close out:** check subtasks, Done with summary comment; optionally annotate `design/gap_analysis.md` §4.6 as resolved.

---

## 8. Risks & Notes

| Risk                                                                    | Mitigation                                                                                                                                                             |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VizieR main site (CDS Strasbourg) is down; mirrors can be flaky         | Generator targets the verified-working CfA mirror, lists fallbacks in comments, and **the CSV output is committed** — runtime never touches the network.               |
| 1.7 MB `?raw` string in bundle                                          | Accepted for now (§5); compact-binary encoding is a documented future optimization, not this ticket's problem.                                                         |
| Babylon empty-mesh edge cases (0-vertex `VertexData.applyToMesh`)       | Sad-path test constructs it under NullEngine first thing; guard added if Babylon complains.                                                                            |
| Culling pops at screen edges (cone too tight for ultrawide/FOV changes) | 15° margin on top of camera FOV; margin is a named constant tuned at the visual gate; FOV ≥ 180° disables culling entirely.                                            |
| Per-frame index-buffer uploads (71K indices worst case ≈ 285 KB)        | Epsilon-throttled — rebuilds only when the camera actually moves; dense-mode worst case is still trivial vs. a frame budget.                                           |
| Uniform `pointSize` (no per-star size in StandardMaterial points cloud) | Ticket only requires brightness→color mapping; per-star sizes belong to ticket `phase-9-10-polish-starfield-rendering-…` — see §10 for the thin-instance upgrade path. |
| Vertex-color assumption wrong on some path                              | Verified directly against Babylon 9's `default.fragment.js` (§1.2) **and** covered by the RGB(1,1,1)/reddish tests reading actual vertex data.                         |

## 9. Out of Scope (explicitly deferred)

- Settings-menu wiring for density (original `starfield` pref) — later settings phase consumes `setDensity()`.
- Real stellar colors from B–V index; per-star point sizes; star twinkle — ticket `phase-9-10-polish-starfield-rendering-—-evaluate-thin-instances-for-per-star-sizes` (Backlog, depends-on this ticket).
- Milky Way band texture / nebulae — Phase 0.15 texture work.
- Galaxy/spiral-arm star distributions — Tycho-2's real-sky positions already give an authentic sky.

---

## 10. Rendering-approach note (Kevin, 2026-12-15): thin instances considered & deferred to 9.10

Phase 1.2 renders **one mesh with one vertex per star** (`pointsCloud`), not N copies of an identical mesh — there is no repeated geometry to instance, and it is already a single draw call. Thin instances become the right tool in the polish pass if stars graduate from GL points to **glow-sprite quads**: one quad mesh + `thinInstanceSetBuffer` for per-instance matrices, colors, and (the current limitation of this ticket) **per-star sizes**. Trade-offs recorded there: 4× vertex cost (286K vs 71K), and culling shifts from cheap index-buffer range swaps to rebuilding/partial-updating instance buffers. The point-based design stays for 1.2 because the ticket specifies colored points and it keeps brightest-last ordering + camera culling nearly free.

**Kevin's decision (2026-12-15):** ship points now; the evaluation is filed as kanbn ticket **`phase-9-10-polish-starfield-rendering-—-evaluate-thin-instances-for-per-star-sizes`** (Backlog, depends-on Phase 1.2), which explicitly compares thin-instance quads vs a custom-shader `gl_PointSize` path before implementing per-star sizes.
