import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
// Side-effect import registers Ray, which Camera.getForwardRay() needs at
// runtime — Babylon 9 tree-shakes it out otherwise (same trap as the
// sphere/box builder side-effect imports documented in src/prototype/QuickScene.ts).
import '@babylonjs/core/Culling/ray';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import type { Scene } from '@babylonjs/core/scene';
// The catalog rides along as bundled raw text (vite/client declares `*?raw`
// modules), so it works identically in web dev/build, Electron's file://
// context, and vitest — no runtime fetch. See implementation_plan.md §1.2.
import catalogRaw from '../../data/starfield/stars.csv?raw';

/** Density level for the starfield (original game: starfield pref 0=sparse, 2=dense). */
export type StarDensity = 'sparse' | 'dense';

/** One catalog star. Magnitude is apparent visual magnitude (smaller = brighter). */
export interface StarRecord {
  /** Right ascension in degrees [0, 360), ICRS (≈ J2000). */
  raDeg: number;
  /** Declination in degrees [-90, 90], ICRS (≈ J2000). */
  decDeg: number;
  /** Apparent visual magnitude, clamped to [magnitudeMin, magnitudeMax] on parse. */
  magnitude: number;
}

/**
 * Public starfield contract (design/implementation_plan_v1.md §5.2), extended
 * with dispose() for lifecycle ownership and starCount for tests/debugging.
 */
export interface IStarfield {
  /** Build the star mesh + material into the scene and apply the initial density. */
  create(scene: Scene): void;
  /** Switch between sparse (brightest ~6.5K) and dense (all ~71K) stars. */
  setDensity(density: StarDensity): void;
  /** Re-center the shell on the camera and refresh frustum culling. Call per frame. */
  updateCamera(camera: Camera): void;
  /** Number of candidate stars for the current density (before culling). */
  readonly starCount: number;
  /** Disposes the star mesh and material. Idempotent — safe to call twice. */
  dispose(): void;
}

/**
 * Tunable constants, exported for tests. denseMagnitudeMax/sparseMagnitudeMax
 * are emitted by scripts/generate-star-catalog.mjs (run 2026-12-15 against
 * VizieR I/259/tyc2: 71,412 stars at Vt ≤ 8.5; 6,789 at Vt ≤ 6.35).
 */
export const STARFIELD_CONSTANTS = {
  /** Catalog magnitude ceiling — the dense set is everything at or below this. */
  denseMagnitudeMax: 8.5,
  /** Sparse cutoff — stars brighter than this are kept in sparse mode (~6.5K). */
  sparseMagnitudeMax: 6.35,
  /** Magnitude clamp range for invalid input (parser sad path). */
  magnitudeMin: 0,
  magnitudeMax: 8.5,
  /** Radius of the skybox shell star directions are projected onto (game units). */
  shellRadius: 500,
  /** GL point size — uniform; brightness is carried by vertex color instead. */
  pointSize: 2,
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
 * Parses the bundled star catalog CSV into records.
 *
 * Lines starting with '#' (provenance header) and blank lines are skipped.
 * Rows whose RA/Dec or magnitude cannot be parsed are dropped; magnitudes that
 * parse but fall outside [magnitudeMin, magnitudeMax] are clamped (ticket sad
 * path). Input order is preserved — the generator emits dimmest-first, and
 * callers injecting fixtures control their own ordering.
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
 * the ticket requires the brightest star to be exactly RGB(1,1,1), and the real
 * Tycho-2 subset tops out at Vt 1.905 (Sirius isn't in the catalog), so a fixed
 * [0, 8.5] normalization would leave no star pure white. Degenerate ranges
 * (all stars equal magnitude) normalize to 0.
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
 * Real-catalog starfield (Phase 1.2): ~71K Tycho-2 stars rendered as one
 * points-cloud mesh with per-star vertex colors, two density levels, and
 * behind-camera culling via index-buffer updates.
 *
 * Storage invariant (baked into the catalog file and re-applied in the
 * constructor): stars are sorted by magnitude DESCENDING — dimmest first — so
 * the sparse set is a contiguous suffix and the index buffer draws brightest
 * last for depth ordering.
 */
export class Starfield implements IStarfield {
  private readonly stars: StarRecord[];
  /** Unit directions (shell radius applied at mesh build time), 3 floats per star. */
  private readonly directions: Float32Array;
  private mesh: Mesh | null = null;
  private material: StandardMaterial | null = null;
  private density: StarDensity = 'dense';
  /** First index of the sparse suffix (stars at or below sparseMagnitudeMax). */
  private readonly firstSparseIndex: number;
  private lastForward: Vector3 | null = null;
  private lastCosLimit = -1;
  private lastPosition: Vector3 | null = null;

  constructor(stars: StarRecord[] = parseStarCatalog(catalogRaw)) {
    // Copy + sort so injected fixtures get the same dimmest-first invariant
    // the generated catalog file already satisfies.
    this.stars = [...stars].sort((a, b) => b.magnitude - a.magnitude);
    const sparseStart = this.stars.findIndex(
      (star) => star.magnitude <= STARFIELD_CONSTANTS.sparseMagnitudeMax,
    );
    // -1 means no star qualifies for sparse mode; an empty suffix is correct.
    this.firstSparseIndex = sparseStart === -1 ? this.stars.length : sparseStart;

    // Unit directions are immutable after construction — computed once here so
    // create() only builds GPU buffers (and the field can be readonly).
    this.directions = new Float32Array(this.stars.length * 3);
    this.stars.forEach((star, index) => {
      const [x, y, z] = raDecToUnitVector(star.raDeg, star.decDeg);
      this.directions[index * 3] = x;
      this.directions[index * 3 + 1] = y;
      this.directions[index * 3 + 2] = z;
    });
  }

  /** {@inheritDoc IStarfield.create} */
  public create(scene: Scene): void {
    const positions: number[] = [];
    const colors: number[] = [];

    // Data-driven brightness range: stars are sorted dimmest-first, so the
    // extremes are the array ends (ticket: brightest star must be RGB(1,1,1)).
    const dimmestMagnitude = this.stars[0]?.magnitude ?? STARFIELD_CONSTANTS.magnitudeMax;
    const brightestMagnitude =
      this.stars[this.stars.length - 1]?.magnitude ?? STARFIELD_CONSTANTS.magnitudeMin;

    this.stars.forEach((star, index) => {
      const base = index * 3;
      positions.push(
        this.directions[base] * STARFIELD_CONSTANTS.shellRadius,
        this.directions[base + 1] * STARFIELD_CONSTANTS.shellRadius,
        this.directions[base + 2] * STARFIELD_CONSTANTS.shellRadius,
      );
      const color = magnitudeToColor(star.magnitude, brightestMagnitude, dimmestMagnitude);
      colors.push(color.r, color.g, color.b, 1);
    });

    // Empty catalogs still produce a valid (vertex-less) mesh — the ticket's
    // sad path requires "renders nothing without crashing".
    const mesh = new Mesh(STARFIELD_MESH_NAME, scene);
    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.colors = colors;
    vertexData.applyToMesh(mesh);
    // Visibility is managed by our own index buffer (updateCamera), so Babylon's
    // frustum culling must never drop the whole mesh. The shell is centered on
    // the camera and always intersects the frustum, but being explicit avoids
    // bounding-info edge cases.
    mesh.alwaysSelectAsActiveMesh = true;
    this.mesh = mesh;

    const material = new StandardMaterial(STARFIELD_MATERIAL_NAME, scene);
    material.pointsCloud = true;
    material.pointSize = STARFIELD_CONSTANTS.pointSize;
    // Emissive-only + disableLighting: stars glow on their own. Babylon 9's
    // default fragment shader multiplies vertex colors into the emissive path
    // (baseColor.rgb *= vColor.rgb), so per-star color works unlit.
    material.emissiveColor = new Color3(1, 1, 1);
    material.disableLighting = true;
    mesh.material = material;
    this.material = material;

    // Before the first updateCamera there is no known view direction: draw all
    // candidates of the current density, in storage order (brightest last).
    this.applyIndices(null, -1);
  }

  /** {@inheritDoc IStarfield.setDensity} */
  public setDensity(density: StarDensity): void {
    this.density = density;
    if (!this.mesh) return;
    // Re-apply with the last known view (or everything if updateCamera never ran).
    this.applyIndices(this.lastForward, this.lastCosLimit);
  }

  /** {@inheritDoc IStarfield.updateCamera} */
  public updateCamera(camera: Camera): void {
    if (!this.mesh) return;

    const forward = camera.getForwardRay().direction.clone();
    const position = camera.globalPosition;

    // Throttle: skip the index rebuild when the camera barely moved or turned.
    if (
      this.lastPosition &&
      this.lastForward &&
      Vector3.Distance(position, this.lastPosition) < STARFIELD_CONSTANTS.positionEpsilon &&
      1 - Vector3.Dot(forward, this.lastForward) < STARFIELD_CONSTANTS.forwardEpsilon
    ) {
      return;
    }

    // Skybox follow: the shell is centered on the camera, so stars read as
    // infinitely distant regardless of where the ship flies.
    this.mesh.position.copyFrom(position);

    const cosLimit = Starfield.computeCosLimit(camera);
    this.lastForward = forward;
    // Store the limit too: setDensity() re-applies culling with the last known
    // view, and a stale -1 here would silently disable culling after a switch.
    this.lastCosLimit = cosLimit;
    this.lastPosition = position.clone();
    this.applyIndices(forward, cosLimit);
  }

  /** {@inheritDoc IStarfield.starCount} */
  public get starCount(): number {
    const [start, end] = this.densityRange();
    return end - start;
  }

  /** {@inheritDoc IStarfield.dispose} */
  public dispose(): void {
    this.mesh?.dispose();
    this.material?.dispose();
    this.mesh = null;
    this.material = null;
  }

  /** Candidate [start, end) vertex-index range for the current density. */
  private densityRange(): [number, number] {
    return this.density === 'sparse'
      ? [this.firstSparseIndex, this.stars.length]
      : [0, this.stars.length];
  }

  /**
   * Writes the mesh index buffer for the current density range. A null forward
   * (or cosLimit ≤ -1) means "no culling yet / culling disabled": draw every
   * candidate in storage order.
   */
  private applyIndices(forward: Vector3 | null, cosLimit: number): void {
    if (!this.mesh) return;
    const [start, end] = this.densityRange();
    const indices =
      forward === null || cosLimit <= -1
        ? Uint32Array.from({ length: end - start }, (_, i) => start + i)
        : computeVisibleStarIndices(this.directions, forward, cosLimit, start, end);
    this.mesh.setIndices(indices);
  }

  /**
   * View-cone cosine limit covering the camera's frustum CORNERS (vertical FOV
   * plus aspect-derived horizontal FOV), widened by cullMarginRad so stars never
   * pop at screen edges. Wide FOVs (≥ cullDisabledFovRad) return -1 → no culling.
   */
  private static computeCosLimit(camera: Camera): number {
    const { cullMarginRad, cullDisabledFovRad } = STARFIELD_CONSTANTS;
    const fov = Math.min(camera.fov, Math.PI);
    if (fov >= cullDisabledFovRad) return -1;

    const engine = camera.getScene().getEngine();
    const aspect = engine.getAspectRatio(camera);
    const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;

    // Corner ray in camera space is (±tanH, ±tanV, 1); its cosine to the forward
    // axis is 1 / sqrt(1 + tanV² + tanH²). Adding the margin widens the kept cone.
    const halfV = fov / 2;
    const tanV = Math.tan(halfV);
    const tanH = tanV * safeAspect;
    const cornerAngle = Math.acos(1 / Math.sqrt(1 + tanV * tanV + tanH * tanH));
    return Math.cos(Math.min(cornerAngle + cullMarginRad, Math.PI));
  }
}

/**
 * Factory matching design/implementation_plan_v1.md §7: builds the starfield
 * into the scene and returns the live instance. `stars` is injectable for tests;
 * omit it to load the bundled Tycho-2 catalog.
 */
export function createStarfield(scene: Scene, stars?: StarRecord[]): IStarfield {
  const starfield = new Starfield(stars);
  starfield.create(scene);
  return starfield;
}
