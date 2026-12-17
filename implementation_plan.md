# Implementation Plan — Phase 1.3: Sun mesh (glowing sphere, light source)

**Ticket:** `phase-1-3-create-sun-mesh-glowing-sphere-light-source` (Ready column, assigned Qwen → reassign Echo)
**Status:** PLANNED — awaiting Kevin's go-ahead
**Supersedes:** the Phase 1.2 starfield plan that previously occupied this file (DONE 2026-12-15; ticket closed, code in `src/planets/Starfield.ts`).

---

## 1. Overview

### 1.1 Goal

Replace the prototype's flat-yellow placeholder sun with a production **Sun**: a textured, glowing sphere at the origin plus the scene's primary PointLight — built as real production code (`src/planets/Sun.ts`), *not* an extension of the throwaway `QuickScene.ts`.

### 1.2 The scale question, resolved (Kevin's concern + original-source research)

**The ticket's "radius ~500 game units" is wrong and must be corrected.** It collides with everything else in the codebase: planets sit at 20–150 units, the starfield shell radius is 500 (`Starfield.ts` `STARFIELD_CONSTANTS.shellRadius`), and the camera's `upperRadiusLimit` is 500. A radius-500 sun would swallow the entire solar system.

**Kevin's decision (2026-12-16): semi-realistic scale** — introduce a documented km→units scale like the original game's, with compressed-but-proportional distances. Research into the original Orbit C source (`~/Dev/orbit`) shows exactly how Steve Belczyk did it:

- **Two conversion scales** (`~/Dev/orbit/src/orbit.h:911-912`):
  - `KM_TO_UNITS1 = 6000.0` — for **radii**: `units = km / 6000`. Sun radius = 696,000 km → **116 units**; Earth = 6,371 km → 1.06 units.
  - `KM_TO_UNITS2 = 0.006` — for **distances**: `units = (millions of km) / 0.006`.
- **The original compressed distances too** (`~/Dev/orbit/src/planet.c:373-636`, gated by a `realdistances` flag that defaults to 0/off, settable only via a network mission flag `FLAG_REALDISTANCES` in `client.c:952`). Compressed values are hand-tuned round numbers, roughly 1/10 of real for inner planets and more aggressive for outer ones:

  | Body   | Real (M km) | Compressed (M km) | Compressed units (/0.006) |
  | ------ | ----------- | ----------------- | ------------------------- |
  | Mercury| 57.9 *      | 5.79              | 965                       |
  | Venus  | 108.2       | 10.82             | 1,803                     |
  | Earth  | 149.6       | 14.96             | 2,493                     |
  | Mars   | 227.9       | 22.79             | 3,798                     |
  | Jupiter| 778.4       | 50.0              | 8,333                     |
  | Saturn | 1,427       | 75.0              | 12,500                    |
  | Uranus | 2,871       | 100.0             | 16,667                    |
  | Neptune| 4,498       | 125.0             | 20,833                    |

  \* The original source has `50.79` for Mercury's real distance (`planet.c:373`) — an apparent digit transposition of 57.9; we use the correct 57.9.
- **Moons always use real distances** in the original regardless of the flag (e.g., Moon 0.3844 M km → 64 units) — out of scope for 1.3 but the table shape supports it.
- So "realistic distances" in the strict sense were never on the table — not in our GDD, not in the original game. At true scale the Sun is a 0.5° dot from Earth and planets are invisible; the original compensated with distance-based LOD (spheres near, colored points far — `design/Orbit.md` §6.2). The compressed table preserves *proportional readability*: Sun radius 116 vs Mercury orbit 965 ≈ 12% — the sun is big and present without eating the inner system.

**Consequences for existing constants** (all get touched in this ticket):
- Camera `upperRadiusLimit` 500 → **25,000** (frames compressed Neptune at 20,833).
- Camera default `maxZ` (10,000 in Babylon) would **clip Neptune** — must be raised explicitly to 200,000.
- Camera initial radius 180 → **~400** (dramatic close view of the glowing sun; the whole-system view is a zoom-out away).
- Camera `lowerRadiusLimit` 20 → **130** (stay outside the sun's 116-unit surface).
- Starfield `shellRadius` 500: **unchanged** — it's a camera-following sky shell, scale-independent. (Noted follow-up: if stars ever visually interfere with planets at the new scale, that's ticket 9.10 polish territory.)

### 1.3 The sun texture & brightness (Kevin: "we definitely want it to appear bright")

- **Texture exists:** `public/textures/2k_sun.jpg` (822 KB) and `8k_sun.jpg` (3.7 MB) from the Phase 0.15 asset drop. We use the **2k** — the 8k is wasted memory for a sphere that's rarely fullscreen. Loaded as a relative URL `'textures/2k_sun.jpg'`, which resolves correctly in all three runtimes: Vite dev (serves `public/` at root), web build (`dist/textures/` already exists — `public/` is copied), and Electron (`electron/main.ts:80` loads `index.html` via `loadFile` with Vite `base: './'`; Babylon loads image textures through an `<img>` element, which works under `file://` with relative paths).
- **Brightness = emissive texture + GlowLayer bloom.** The original drew the sun *unlit and flat* (`planet.c:204-247`: `glDisable(GL_LIGHTING)`, solid color `(0.8, 0.8, 0.6)`, no texture — `ReadPlanetTexture` special-cases planet 0 to skip loading). Kevin explicitly wants better: textured **and** bright. Plan: `StandardMaterial` with `emissiveTexture` = sun jpg, `emissiveColor` white, `disableLighting = true` (sun glows on its own — same pattern the prototype and starfield already use), plus a Babylon **`GlowLayer`** (intensity ~1.5) restricted to the sun mesh via `includedOnlyMeshes`. GlowLayer blooms emissive pixels into a soft halo — this is what reads as "bright" on screen. (Alternative considered: `DefaultRenderingPipeline` HDR+bloom — prettier but heavier and affects the whole scene; GlowLayer is the ticket's "emissive glow" flavor and stays local. Revisit in 9.10 polish if desired.)
- **GlowLayer exclusion matters:** prototype planets carry a 15% emissive floor (`QuickScene.ts:92`) — without `includedOnlyMeshes = [sun]`, *every planet would bloom too*.

### 1.4 QuickScene is throwaway (Kevin, 2026-12-16)

`QuickScene.ts` was Phase 1.0 eye-candy only and will not be kept. This ticket follows the **Phase 1.2 pattern**: the placeholder sun/light come *out* of `QuickScene.ts`, production versions move into `src/planets/`. Because the new scale changes orbit distances by ~15-140×, `PLANET_SPECS` distances are rescaled to the compressed table so the scene stays coherent until Phase 3.2 (`PlanetRenderer`, real-scale planets + LOD) replaces them entirely. Planet *radii* stay as-is (exaggerated placeholders — true-scale Earth is 1.06 units, invisible at system range; that's a Phase 3.2 problem with the original's LOD-point solution).

### 1.5 Scope boundary

- **In:** `SolarScale` module (constants + pure converters), `Sun` class + `ISun` interface + factory, GlowLayer, PointLight, QuickScene sun removal + planet distance rescale, OrbitGameStage wiring + camera limit fixes, tests.
- **Out:** the `realdistances` toggle UI (data tables include real values; wiring is a later settings/mission phase), moons/rings/orbit lines, planet textures & LOD (Phase 3.2/3.5), starfield shell changes, sun corona/shader effects (9.10 polish).

---

## 2. Types

All in `src/planets/SolarScale.ts` and `src/planets/Sun.ts`:

```typescript
// src/planets/SolarScale.ts

/** Distance mode: 'compressed' (default, original game's realdistances=0) or 'real'. */
export type DistanceMode = 'compressed' | 'real';

/** Solar-system scale constants ported from the original Orbit C source. */
export const SOLAR_SCALE = {
  /** Radii: units = km / KM_TO_UNITS1. Original: ~/Dev/orbit/src/orbit.h:911. */
  kmToUnits1: 6000,
  /** Distances: units = (millions of km) / KM_TO_UNITS2. Original: orbit.h:912. */
  kmToUnits2: 0.006,
  /** Sun radius in km (IAU nominal solar radius, rounded as in planet.c:362). */
  sunRadiusKm: 696_000,
} as const;

/** One body's distance entry: real & compressed semi-major axis in millions of km. */
export interface BodyDistance {
  realMillionKm: number;
  compressedMillionKm: number;
}

/** Compressed/real orbital distances for the 8 planets, keyed by name. */
export const PLANET_DISTANCES: Readonly<Record<string, BodyDistance>> = {
  mercury: { realMillionKm: 57.9,  compressedMillionKm: 5.79 },
  venus:   { realMillionKm: 108.2, compressedMillionKm: 10.82 },
  earth:   { realMillionKm: 149.6, compressedMillionKm: 14.96 },
  mars:    { realMillionKm: 227.9, compressedMillionKm: 22.79 },
  jupiter: { realMillionKm: 778.4, compressedMillionKm: 50.0 },
  saturn:  { realMillionKm: 1427,  compressedMillionKm: 75.0 },
  uranus:  { realMillionKm: 2871,  compressedMillionKm: 100.0 },
  neptune: { realMillionKm: 4498,  compressedMillionKm: 125.0 },
};

// src/planets/Sun.ts

/** Public contract (mirrors IStarfield's shape from design/implementation_plan_v1.md §5.2). */
export interface ISun {
  /** Build sun mesh + material + point light (+ glow layer) into the scene. */
  create(scene: Scene): void;
  /** The sun sphere mesh (null before create()). */
  readonly mesh: Mesh | null;
  /** The sun's PointLight (null before create()). */
  readonly light: PointLight | null;
  dispose(): void;
}

/** Tunable constants, exported for tests. */
export const SUN_CONSTANTS = {
  /** Equirectangular sun texture (public/textures, Phase 0.15 asset drop). */
  textureUrl: 'textures/2k_sun.jpg',
  /** Sphere tessellation — smooth limb at close camera range. */
  segments: 64,
  /** GlowLayer bloom strength for the "definitely bright" halo. */
  glowIntensity: 1.5,
  /** PointLight intensity (tuned at the browser visual gate). */
  lightIntensity: 3,
  /** PointLight range in units; covers compressed Neptune (20,833) with margin. */
  lightRange: 30_000,
} as const;
```

Mesh/light naming convention (asserted by tests): mesh `sun`, material `sunMaterial`, light `sunLight`, glow layer `sunGlowLayer` — same names the prototype used, so existing name-based assertions keep passing where applicable.

---

## 3. Files

| File | Action | Purpose |
| ---- | ------ | ------- |
| `src/planets/SolarScale.ts` | **Create** | Documented km→units scale ported from the original C source: constants, planet distance table (real + compressed), pure converter functions. The single source of truth every later phase (3.2 PlanetRenderer, missions, weapons ranges) builds on. |
| `src/planets/Sun.ts` | **Create** | `ISun`, `SUN_CONSTANTS`, `Sun` class + `createSun()` factory: textured emissive sphere at origin, GlowLayer bloom, PointLight. Ticket deliverable. |
| `tests/planets/solar-scale.test.ts` | **Create** | Pure-function tests for the scale module (ticket matrix §6). |
| `tests/planets/sun.test.ts` | **Create** | Happy + sad path tests for the Sun under NullEngine (ticket mandates both despite its "N/A" line). |
| `src/prototype/QuickScene.ts` | **Edit** | Remove `createSun()` and `createSunLight()`; drop `sunRadius`/`sunColorHex` from `PROTOTYPE_CONSTANTS`; rescale `PLANET_SPECS` distances to `SOLAR_SCALE` compressed units (radii unchanged as placeholders). Phase 1.2 pattern: placeholder out, production code in. |
| `tests/prototype/QuickScene.test.ts` | **Edit** | Remove the two sun tests; update any distance-layout assertions to the rescaled values. |
| `src/Stages/OrbitGameStage.ts` | **Edit** | Create the real Sun after `createQuickScene()`; dispose it in `dispose()`. Camera fixes: `upperRadiusLimit` 25,000, `lowerRadiusLimit` 130, initial radius ~400, explicit `maxZ = 200_000` (Babylon default 10,000 clips Neptune at 20,833). |
| `tests/OrbitGameStage.test.ts` | **Edit** | Assert the production sun mesh exists (name `sun`, position origin) alongside existing starfield assertions. |

No files deleted. No new npm packages. No config changes. `public/textures/2k_sun.jpg` already committed — nothing to add there.

---

## 4. Functions & Classes

### 4.1 `src/planets/SolarScale.ts` (new)

Pure module, no Babylon imports:

- `kmToRadiusUnits(km: number): number` — `km / SOLAR_SCALE.kmToUnits1`. Guards: non-finite or ≤ 0 → throws `RangeError` (sad path; callers pass catalog data).
- `sunRadiusUnits(): number` — `kmToRadiusUnits(SOLAR_SCALE.sunRadiusKm)` = **116**.
- `millionsKmToDistanceUnits(millionKm: number, mode: DistanceMode): number` — `millionKm / SOLAR_SCALE.kmToUnits2`. Same guards.
- `planetDistanceUnits(name: string, mode: DistanceMode = 'compressed'): number` — looks up `PLANET_DISTANCES[name]`, picks the mode's column, converts. Unknown name → throws `Error` listing valid keys (sad path).

Doc comments cite the original source lines (`orbit.h:911-912`, `planet.c:362-636`) so the provenance survives.

### 4.2 `src/planets/Sun.ts` (new)

Imports follow the codebase's narrow-subpath convention (plus the sphere-builder side-effect import trap documented in `QuickScene.ts:4-9`):

```typescript
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import '@babylonjs/core/Meshes/Builders/sphereBuilder'; // tree-shake guard
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Texture } from '@babylonjs/core/Materials/texture';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
```

**Class `Sun implements ISun`:**

- `constructor()` — no args; state starts null.
- `create(scene)`:
  1. `MeshBuilder.CreateSphere('sun', { diameter: sunRadiusUnits() * 2, segments: SUN_CONSTANTS.segments }, scene)` at origin (default position).
  2. `StandardMaterial('sunMaterial')`: `emissiveTexture = new Texture(SUN_CONSTANTS.textureUrl, scene)`, `emissiveColor = Color3.White()`, `disableLighting = true`. (Emissive texture × white emissive color = texture at full brightness; the GlowLayer then blooms it.)
  3. `PointLight('sunLight', Vector3.Zero(), scene)` with `intensity`/`range` from constants. Range 30,000 covers compressed Neptune (20,833); if real-distance mode ever ships, range must scale (~750,000 for Neptune) — noted in a comment.
  4. `GlowLayer('sunGlowLayer', scene, { intensity? })` — intensity set via `glowLayer.intensity = SUN_CONSTANTS.glowIntensity`; **`includedOnlyMeshes = [mesh]`** so prototype planets' 15% emissive floor doesn't bloom.
- Getters `mesh`, `light` (null before create — sad-path contract).
- `dispose()`: disposes glow layer, light, mesh, material in that order; nulls state; **idempotent** (double-dispose is a no-op).

**Factory:** `export function createSun(scene: Scene): ISun` — constructs and calls `create(scene)`, returns the instance (mirrors `createStarfield`).

### 4.3 `src/prototype/QuickScene.ts` (modified)

- Delete `createSun()` (lines ~57-70) and `createSunLight()` (lines ~113-121); remove their calls from `createQuickScene()`; drop `sunRadius`/`sunColorHex` from `PROTOTYPE_CONSTANTS`; drop now-unused imports (`PointLight`, and `Color3` only if unused elsewhere — it's still used by planets/ship).
- `PLANET_SPECS` distances rescaled to compressed units: mercury 965, venus 1803, earth 2493, mars 3798, jupiter 8333, saturn 12500, uranus 16667, neptune 20833. Radii unchanged (placeholder exaggeration until Phase 3.2). The `PlanetSpec.distance` doc comment ("compressed orbital distance… NOT real AU") stays accurate — now it's *the original game's* compression.
- Update the file header comment: sun + light now come from `src/planets/Sun.ts` via OrbitGameStage (same note style Phase 1.2 left for the starfield).

### 4.4 `src/Stages/OrbitGameStage.ts` (modified)

- Import `createSun, type ISun`; field `private sun: ISun | null = null`.
- In `awake()`, after `createQuickScene(this.scene)`: `this.sun = createSun(this.scene);`
- Camera changes in `awake()`: initial radius `180 → 400`; `lowerRadiusLimit = 130`; `upperRadiusLimit = 25_000`; add `camera.maxZ = 200_000;` (comment: Babylon default 10,000 clips compressed Neptune at 20,833).
- `dispose()`: `this.sun?.dispose(); this.sun = null;` before the starfield disposal.

### 4.5 Removed functions

- `createSun(scene)` and `createSunLight(scene)` from `src/prototype/QuickScene.ts` — replaced by `src/planets/Sun.ts`. No external callers (both were private to QuickScene).

---

## 5. Dependencies

**None new.** `@babylonjs/core` 9.x (`GlowLayer`, `Texture`, `PointLight` all present), vitest + NullEngine, Vite `public/` copying — all in place. The sun texture is already committed under `public/textures/`.

---

## 6. Testing

### 6.1 `tests/planets/solar-scale.test.ts` (new)

Pure functions, no engine needed:

- **Happy:** `kmToRadiusUnits(696_000) === 116`; `sunRadiusUnits() === 116`; `planetDistanceUnits('earth') === 2493` (compressed default); `planetDistanceUnits('earth', 'real') ≈ 24,933`; `planetDistanceUnits('neptune', 'real') ≈ 749,667`; monotonicity — compressed distances strictly increase Mercury→Neptune; every compressed value < its real value.
- **Sad:** `kmToRadiusUnits(0)`, `(-5)`, `(NaN)`, `(Infinity)` all throw `RangeError`; `planetDistanceUnits('pluto')` throws with a helpful message; `planetDistanceUnits('')` throws.

### 6.2 `tests/planets/sun.test.ts` (new)

NullEngine + real `Scene` (same pattern as `tests/planets/starfield.test.ts`). Texture loading under NullEngine is async/no-op — assert texture *assignment*, not pixels.

- **Happy:** after `create(scene)`: mesh named `sun` exists at position `(0,0,0)`; bounding-box extent ≈ 2×116 units (±5%); material is `StandardMaterial` named `sunMaterial` with `disableLighting === true`, `emissiveTexture !== null`, `emissiveColor` white; `PointLight` named `sunLight` at origin with `intensity > 0` and `range ≥ 25,000`; a `GlowLayer` named `sunGlowLayer` exists whose included-meshes list contains the sun.
- **Sad:** before `create()`, `mesh`/`light` getters return null; `dispose()` before `create()` doesn't throw; double `dispose()` is idempotent; after dispose, mesh/light are disposed (`isDisposed()` true) and getters return null.

### 6.3 Existing test edits

- `tests/prototype/QuickScene.test.ts`: delete the two sun tests ("sun exists…", emissive assertion at line ~48-51); update distance assertions to rescaled values; everything else untouched.
- `tests/OrbitGameStage.test.ts`: add assertions — mesh named `sun` exists at origin with radius ≈ 116; camera `upperRadiusLimit === 25_000`.

### 6.4 Gates

- `npm run lint && npm run test:run` green; `tsc -b tsconfig.build.json` clean; ≥90% coverage on the new modules (all logic is pure functions + thin Babylon glue).
- **Manual visual gate (Kevin):** `npm run dev` → sun is a bright, textured, glowing sphere at origin with a bloom halo; zooming out reveals rescaled planets still lit on their day sides by the point light; no clipping when zoomed fully out (Neptune visible, not depth-clipped); Electron build spot-check that the texture loads under `file://`.

---

## 7. Implementation Order

1. **Ticket hygiene:** move ticket to In Progress, reassign Qwen → Echo; comment recording (a) the scale decision + original-source provenance (`orbit.h:911-912`, `planet.c` tables), (b) that the ticket's "radius ~500" subtask text is wrong and gets corrected to 116 units, (c) QuickScene-is-throwaway clarification. Fix the subtask text in the ticket itself.
2. **`src/planets/SolarScale.ts`** + `tests/planets/solar-scale.test.ts`. *Gate: scale tests green.*
3. **`src/planets/Sun.ts`** + `tests/planets/sun.test.ts`. *Gate: sun tests green, tsc clean.*
4. **QuickScene cleanup:** remove placeholder sun/light, rescale `PLANET_SPECS` distances, update prototype tests. *Gate: prototype tests green.*
5. **OrbitGameStage wiring:** create/dispose Sun; camera limits + maxZ; update stage test. *Gate: all suites green.*
6. **Browser verification (Kevin):** visual gate per §6.4; tune `glowIntensity`, `lightIntensity`, initial camera radius if the first pass looks off.
7. **Close out:** check subtasks, Done with summary comment; note follow-ups (real-distance toggle → settings phase; planet true-scale + LOD → 3.2; starfield shell revisit → 9.10 if needed).

---

## 8. Risks & Notes

| Risk | Mitigation |
| ---- | ---------- |
| GlowLayer under NullEngine (render-target creation) | GlowLayer is widely used headlessly in Babylon tests; if it misbehaves, the sun tests split glow assertions behind an `engine.isNullEngine` guard — but try unguarded first. |
| Texture 404s under Electron `file://` | Relative URL + Vite `base: './'` + Babylon's `<img>`-based loading is the standard working combo; explicit Electron spot-check in the visual gate (§6.4). Fallback if broken: `?url` import or bundling into `assets/`. |
| Prototype planets become near-invisible dots at rescaled distances (true-scale Earth = 1.06 units) | Accepted — radii stay exaggerated placeholders; Phase 3.2 delivers the original's LOD scheme (spheres near, colored points far). The visual gate is about the *sun*, not planet visibility. |
| PointLight range vs. real-distance mode (Neptune real = 749,667 units) | Out of scope; comment in `Sun.ts` records that `lightRange` must scale if the toggle ever ships. |
| Camera maxZ/starfield shell interaction at 20K+ zoom-out | Star shell follows the camera (radius 500 around it), so stars never clip; planets between camera and shell render normally. Point-sized stars occluding nothing meaningful. Revisit only if 9.10 polish says so. |
| Original-source Mercury "real" value typo (50.79 vs 57.9) | We use the astronomically correct 57.9; noted in §1.2 table footnote and a code comment. |

## 9. Out of Scope (explicitly deferred)

- `realdistances` toggle UI / mission flag wiring — data tables carry real values now; the switch is a later settings/mission phase.
- Moons, rings, orbit lines, planet textures & LOD — Phase 3.2 (`PlanetRenderer`) + 3.5 (textures).
- Sun corona shader, lens flare, animated sun texture — ticket 9.10 polish family.
- Starfield shellRadius change — unchanged this ticket; 9.10 if visual evidence demands it.