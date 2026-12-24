/**
 * Pure starfield math + tunable constants (implementation_plan.md, Render
 * layer → Starfield: "RA/DE→vector conversion at load, magnitude-filtered
 * sparse/dense modes"). Function-only utility module — exempt from the
 * one-class-per-file rule by docs/coding_standards.md rule 1 — so the
 * Starfield class (src/render/Starfield.ts) stays thin and every formula here
 * is directly unit-testable without a Babylon scene (tests/render/StarMath.test.ts).
 *
 * Nothing in this file touches a Scene, Mesh, or the DOM.
 *
 * @see docs/game_specification.md §13 — the original `starfield` preference
 */
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StarRecord } from './StarRecord.js';

/**
 * Tunable constants, exported for tests and future phases.
 * denseMagnitudeMax/sparseMagnitudeMax are the cutoffs the catalog generator
 * used (Tycho-2 subset: 71,412 stars at Vt ≤ 8.5; 6,789 at Vt ≤ 6.35 — see
 * the provenance header of data/starfield/stars.csv).
 */
export const STARFIELD_CONSTANTS = {
  /** Catalog magnitude ceiling — the dense set is everything at or below this. */
  denseMagnitudeMax: 8.5,
  /** Sparse cutoff — stars brighter than this are kept in sparse mode (~6.8K). */
  sparseMagnitudeMax: 6.35,
  /** Magnitude clamp range for invalid input (parser sad path). */
  magnitudeMin: 0,
  magnitudeMax: 8.5,
  /** Radius of the skybox shell star directions are projected onto (game units). */
  shellRadius: 500,
  /**
   * Target APPARENT size of each star in CSS pixels. Stars are camera-facing
   * quads — not GL points — because WebGPU has no gl_PointSize equivalent and
   * rasterizes point-list primitives at a fixed 1px, which renders stars at
   * half their apparent size on DPR-2 displays. Quad world size is derived
   * from this value so every star covers exactly this many CSS pixels on any
   * display (see starQuadHalfSize).
   */
  apparentSizePx: 2,
  /**
   * FOV assumed for the placeholder geometry built in Starfield.create(),
   * before the first updateCamera() supplies the live camera's FOV/viewport.
   * Matches Babylon's default camera FOV (~46°) so the placeholder is already
   * close; callers that invoke updateCamera() right after create() never
   * render the placeholder.
   */
  initialFovRad: 0.8,
  /** Viewport height (CSS px) used when the engine cannot report one (NullEngine/tests). */
  fallbackViewportHeightPx: 900,
  /** Extra cone half-angle (radians) added to the view-corner angle before culling. */
  cullMarginRad: Math.PI / 12,
  /** FOV at/above which culling is disabled entirely (original game reaches 180°). */
  cullDisabledFovRad: Math.PI * 0.98,
  /** Camera-move thresholds below which updateCamera skips the index rebuild. */
  positionEpsilon: 0.01,
  forwardEpsilon: 0.001,
} as const;

/** Mesh/material names — asserted by tests and reused by stage-level checks. */
export const STARFIELD_MESH_NAME = 'starfield';
export const STARFIELD_MATERIAL_NAME = 'starfieldMaterial';

/**
 * Parses the bundled star catalog CSV (`data/starfield/stars.csv`) into records.
 *
 * Lines starting with '#' (provenance header) and blank lines are skipped.
 * Rows whose RA/Dec or magnitude cannot be parsed are dropped; magnitudes that
 * parse but fall outside [magnitudeMin, magnitudeMax] are clamped (sad path).
 * Input order is preserved — the generator emits dimmest-first, and callers
 * injecting fixtures control their own ordering.
 *
 * @param raw - Full text content of the catalog CSV.
 * @returns Parsed star records in input order.
 */
export function parseStarCatalog(raw: string): StarRecord[] {
  const stars: StarRecord[] = [];
  for (const line of raw.split('\n')) {
    if (line.startsWith('#') || line.trim() === '') continue;
    const [raText, decText, magText] = line.split(',');
    const raDeg = Number.parseFloat(raText);
    const decDeg = Number.parseFloat(decText);
    const magnitude = Number.parseFloat(magText);
    if (!Number.isFinite(raDeg) || !Number.isFinite(decDeg)) continue;
    if (!Number.isFinite(magnitude)) continue;
    stars.push({
      raDeg,
      decDeg,
      magnitude: Math.min(
        Math.max(magnitude, STARFIELD_CONSTANTS.magnitudeMin),
        STARFIELD_CONSTANTS.magnitudeMax,
      ),
    });
  }
  return stars;
}

/**
 * Maps equatorial coordinates to a Y-up unit vector (Babylon is Y-up; Dec is
 * latitude, RA is longitude around Y). The mapping is a pure rotation — no
 * reflection — so the sky keeps its handedness.
 *
 * @param raDeg - Right ascension in degrees.
 * @param decDeg - Declination in degrees.
 * @returns Unit [x, y, z] direction for the star.
 */
export function raDecToUnitVector(raDeg: number, decDeg: number): [number, number, number] {
  const ra = (raDeg * Math.PI) / 180;
  const dec = (decDeg * Math.PI) / 180;
  const cosDec = Math.cos(dec);
  return [cosDec * Math.cos(ra), Math.sin(dec), cosDec * Math.sin(ra)];
}

/**
 * Normalized position of a magnitude within [minMagnitude, maxMagnitude] — the
 * ACTUAL brightest/dimmest magnitudes of the loaded catalog, not fixed bounds:
 * the brightest star must be exactly RGB(1,1,1), and the real Tycho-2 subset
 * tops out at Vt 1.905 (Sirius isn't in the catalog), so a fixed [0, 8.5]
 * normalization would leave no star pure white. Degenerate ranges (all stars
 * equal magnitude) normalize to 0.
 *
 * @param magnitude - The star's magnitude.
 * @param minMagnitude - Brightest magnitude in the catalog.
 * @param maxMagnitude - Dimmest magnitude in the catalog.
 * @returns Normalized brightness position in [0, 1].
 */
function normalizedMagnitude(
  magnitude: number,
  minMagnitude: number,
  maxMagnitude: number,
): number {
  const range = maxMagnitude - minMagnitude;
  if (range <= 0) return 0;
  const t = (magnitude - minMagnitude) / range;
  return Math.min(Math.max(t, 0), 1);
}

/**
 * Brightness in [0.2, 1]: the brightest catalog stars map to 1.0 and the
 * dimmest to a 0.2 floor so faint stars stay visible as points.
 *
 * @param magnitude - The star's magnitude.
 * @param minMagnitude - Brightest magnitude in the catalog.
 * @param maxMagnitude - Dimmest magnitude in the catalog.
 * @returns Linear brightness factor in [0.2, 1].
 */
export function magnitudeToBrightness(
  magnitude: number,
  minMagnitude: number,
  maxMagnitude: number,
): number {
  return 1 - 0.8 * normalizedMagnitude(magnitude, minMagnitude, maxMagnitude);
}

/**
 * Star color: hue lerps white → reddish as stars dim, scaled by brightness.
 * Brightest (magnitude = minMagnitude) ⇒ exactly (1, 1, 1); dimmest ⇒
 * (0.2, 0.1, 0.06) — reddish tint.
 *
 * @param magnitude - The star's magnitude.
 * @param minMagnitude - Brightest magnitude in the catalog.
 * @param maxMagnitude - Dimmest magnitude in the catalog.
 * @returns The star's vertex color.
 */
export function magnitudeToColor(
  magnitude: number,
  minMagnitude: number,
  maxMagnitude: number,
): Color3 {
  const t = normalizedMagnitude(magnitude, minMagnitude, maxMagnitude);
  const brightness = magnitudeToBrightness(magnitude, minMagnitude, maxMagnitude);
  return new Color3(brightness, brightness * (1 - 0.5 * t), brightness * (1 - 0.7 * t));
}

/**
 * Indices of stars whose unit direction lies inside a view cone, in array
 * order (which preserves the dimmest-first storage ⇒ brightest-last draw
 * order). A cosLimit ≤ -1 (or a zero-length forward) keeps everything — that
 * is how very wide FOVs disable culling. `startIndex`/`endIndex` restrict the
 * scan to a density range without copying the directions array.
 *
 * @param directions - Flat unit directions, 3 floats per star.
 * @param forward - Camera forward vector (any length; normalized internally).
 * @param cosLimit - Minimum cosine-to-forward for a star to be kept.
 * @param startIndex - First star index to scan (inclusive, default 0).
 * @param endIndex - Last star index to scan (exclusive, default all).
 * @returns Kept star indices as a Uint32Array.
 */
export function computeVisibleStarIndices(
  directions: Float32Array,
  forward: Vector3,
  cosLimit: number,
  startIndex = 0,
  endIndex = directions.length / 3,
): Uint32Array {
  const visible: number[] = [];
  const length = forward.length();
  if (cosLimit > -1 && length > 0) {
    const fx = forward.x / length;
    const fy = forward.y / length;
    const fz = forward.z / length;
    for (let i = startIndex; i < endIndex; i += 1) {
      const base = i * 3;
      const dot = directions[base] * fx + directions[base + 1] * fy + directions[base + 2] * fz;
      if (dot >= cosLimit) visible.push(i);
    }
  } else {
    for (let i = startIndex; i < endIndex; i += 1) visible.push(i);
  }
  return Uint32Array.from(visible);
}

/**
 * World-space half-size of a star quad that appears `sizePx` CSS pixels tall
 * at `shellRadius` distance, for the given FOV and viewport height.
 *
 * Derivation: a world segment of length L perpendicular to the view axis at
 * distance D covers L / (2·tan(fov/2)·D) of the viewport height, so
 * apparent_px = L·H / (2·tan(fov/2)·D). Solving for L = 2·halfSize gives the
 * formula below. DPR cancels out — both the framebuffer height and the target
 * size scale with it — which is exactly why quads replace GL points here.
 *
 * Note: flat quads hold a constant pixel size only for FOVs well under π/2;
 * beyond that the projection itself degenerates. This game's camera FOV is
 * fixed at Babylon's default, so the formula stays in its accurate regime.
 *
 * @param fovRad - Camera vertical field of view in radians.
 * @param shellRadius - Distance from camera to the star shell (game units).
 * @param sizePx - Target apparent star size in CSS pixels.
 * @param viewportHeightPx - Viewport height in CSS pixels.
 * @returns Quad half-size in world units.
 */
export function starQuadHalfSize(
  fovRad: number,
  shellRadius: number,
  sizePx: number,
  viewportHeightPx: number,
): number {
  // tan() diverges at fov = π; clamp so degenerate inputs stay finite.
  const safeFov = Math.min(Math.max(fovRad, 1e-3), Math.PI - 1e-3);
  const safeHeight = viewportHeightPx > 0 ? viewportHeightPx : 1;
  return (Math.tan(safeFov / 2) * shellRadius * sizePx) / safeHeight;
}
