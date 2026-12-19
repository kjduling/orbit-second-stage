import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexBuffer } from '@babylonjs/core/Meshes/buffer';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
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
  /**
   * Target APPARENT size of each star in CSS pixels. Stars are camera-facing
   * quads — not GL points — because WebGPU has no gl_PointSize equivalent and
   * rasterizes point-list primitives at a fixed 1px, which rendered stars at
   * half their apparent size on DPR-2 displays (and made them invisible-ish
   * next to the WebGL fallback). Quad world size is derived from this value so
   * every star covers exactly this many CSS pixels on any display.
   */
  apparentSizePx: 2,
  /**
   * FOV assumed for the placeholder geometry built in create(), before the
   * first updateCamera() supplies the live camera's FOV/viewport. Matches
   * Babylon's default camera FOV (~46°) so the placeholder is already close;
   * stages that call updateCamera() right after create() never render it.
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
 * Real-catalog starfield (Phase 1.2): ~71K Tycho-2 stars rendered as camera-
 * facing quads — one 4-vertex billboard per star, oriented perpendicular to
 * its radial direction so it always faces the camera head-on (the shell is
 * centered on the camera). Quads instead of GL points because WebGPU has no
 * point-size control; quad world size is derived from the target apparent
 * pixel size, so stars look identical on every engine and DPR. Two density
 * levels and behind-camera culling via index-buffer updates.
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
  /**
   * Per-star orthonormal tangent basis (u, v) perpendicular to the radial
   * direction — 6 floats per star. Computed once so quad rebuilds on resize
   * are pure arithmetic (no cross products / normalizes per frame).
   */
  private readonly quadBasis: Float32Array;
  private mesh: Mesh | null = null;
  private material: StandardMaterial | null = null;
  /** Quad corner positions, 12 floats per star (4 corners × xyz); rewritten on resize. */
  private positions: Float32Array | null = null;
  private density: StarDensity = 'dense';
  /** First index of the sparse suffix (stars at or below sparseMagnitudeMax). */
  private readonly firstSparseIndex: number;
  private lastForward: Vector3 | null = null;
  private lastCosLimit = -1;
  private lastPosition: Vector3 | null = null;
  /** Quad half-size the current positions were built for (resize detection). */
  private appliedHalfSize = 0;

  /**
   * Copies + sorts the star list dimmest-first (the storage invariant — see
   * the class note), locates the sparse-mode suffix, and precomputes unit
   * directions and per-star quad tangent bases so create()/resize rebuilds are
   * pure arithmetic.
   *
   * @param stars — Catalog records; defaults to the bundled Tycho-2 catalog.
   * Injected fixtures get the same sort treatment as the generated file.
   */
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
    this.quadBasis = new Float32Array(this.stars.length * 6);
    this.stars.forEach((star, index) => {
      const base = index * 3;
      const [x, y, z] = raDecToUnitVector(star.raDeg, star.decDeg);
      this.directions[base] = x;
      this.directions[base + 1] = y;
      this.directions[base + 2] = z;

      // Tangent basis: u = normalize(cross(a, d)) with `a` the coordinate axis
      // least aligned with d (keeps the cross product well-conditioned at the
      // poles), then v = cross(d, u) — unit by construction, perpendicular to
      // both. Deterministic, so rebuilds are stable.
      const useY = Math.abs(y) < 0.9;
      const ax = useY ? 0 : 1;
      const ay = useY ? 1 : 0;
      let ux = ay * z;
      let uy = -ax * z;
      let uz = ax * y - ay * x;
      const uLength = Math.hypot(ux, uy, uz);
      ux /= uLength;
      uy /= uLength;
      uz /= uLength;
      const basis = index * 6;
      this.quadBasis[basis] = ux;
      this.quadBasis[basis + 1] = uy;
      this.quadBasis[basis + 2] = uz;
      this.quadBasis[basis + 3] = y * uz - z * uy;
      this.quadBasis[basis + 4] = z * ux - x * uz;
      this.quadBasis[basis + 5] = x * uy - y * ux;
    });
  }

  /** {@inheritDoc IStarfield.create} */
  public create(scene: Scene): void {
    const starCount = this.stars.length;
    const positions = new Float32Array(starCount * 12); // 4 corners × xyz
    const colors = new Float32Array(starCount * 16); // 4 corners × RGBA

    // Data-driven brightness range: stars are sorted dimmest-first, so the
    // extremes are the array ends (ticket: brightest star must be RGB(1,1,1)).
    const dimmestMagnitude = this.stars[0]?.magnitude ?? STARFIELD_CONSTANTS.magnitudeMax;
    const brightestMagnitude =
      this.stars[this.stars.length - 1]?.magnitude ?? STARFIELD_CONSTANTS.magnitudeMin;

    this.stars.forEach((star, index) => {
      const color = magnitudeToColor(star.magnitude, brightestMagnitude, dimmestMagnitude);
      const base = index * 16;
      for (let corner = 0; corner < 4; corner += 1) {
        colors[base + corner * 4] = color.r;
        colors[base + corner * 4 + 1] = color.g;
        colors[base + corner * 4 + 2] = color.b;
        colors[base + corner * 4 + 3] = 1;
      }
    });

    // Placeholder sizing until the first updateCamera() supplies the live
    // camera's FOV/viewport (stages call it immediately after create(), before
    // the first frame, so the placeholder is never actually rendered).
    this.appliedHalfSize = starQuadHalfSize(
      STARFIELD_CONSTANTS.initialFovRad,
      STARFIELD_CONSTANTS.shellRadius,
      STARFIELD_CONSTANTS.apparentSizePx,
      STARFIELD_CONSTANTS.fallbackViewportHeightPx,
    );
    this.fillPositions(positions, this.appliedHalfSize);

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
    this.positions = positions;

    const material = new StandardMaterial(STARFIELD_MATERIAL_NAME, scene);
    // Emissive-only + disableLighting: stars glow on their own. Babylon 9's
    // default fragment shader multiplies vertex colors into the emissive path
    // (baseColor.rgb *= vColor.rgb), so per-star color works unlit.
    material.emissiveColor = new Color3(1, 1, 1);
    material.disableLighting = true;
    // Quads face the camera via radial orientation; rendering both sides means
    // winding order never matters.
    material.backFaceCulling = false;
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

    // Re-derive quad size when the FOV or viewport height changes (window
    // resize, display swap) — a cheap float compare, safe to run every frame.
    // Before the move throttle on purpose: resizing does not move the camera.
    this.syncStarSize(camera);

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
    this.positions = null;
  }

  /** Candidate [start, end) vertex-index range for the current density. */
  private densityRange(): [number, number] {
    return this.density === 'sparse'
      ? [this.firstSparseIndex, this.stars.length]
      : [0, this.stars.length];
  }

  /**
   * Keeps quad world size in sync with the camera FOV and viewport height so
   * stars keep their apparent CSS-pixel size on any display. Resizes are rare;
   * the rebuild only runs when the derived half-size actually changes.
   */
  private syncStarSize(camera: Camera): void {
    const positions = this.positions;
    if (!positions) return;
    const engine = camera.getScene().getEngine();
    const halfSize = starQuadHalfSize(
      camera.fov,
      STARFIELD_CONSTANTS.shellRadius,
      STARFIELD_CONSTANTS.apparentSizePx,
      this.viewportCssHeight(engine),
    );
    if (Math.abs(halfSize - this.appliedHalfSize) <= halfSize * 1e-6) return;
    this.appliedHalfSize = halfSize;
    this.fillPositions(positions, halfSize);
    this.mesh?.setVerticesData(VertexBuffer.PositionKind, positions);
  }

  /** Viewport height in CSS pixels — the unit apparent size is expressed in. */
  private viewportCssHeight(engine: AbstractEngine): number {
    const canvas = engine.getRenderingCanvas();
    if (canvas && canvas.clientHeight > 0) return canvas.clientHeight;
    // No canvas (NullEngine/tests): framebuffer height × hardware scaling level
    // converts device pixels back to CSS pixels under adaptToDeviceRatio.
    const cssHeight = engine.getRenderHeight() * engine.getHardwareScalingLevel();
    return cssHeight > 0 ? cssHeight : STARFIELD_CONSTANTS.fallbackViewportHeightPx;
  }

  /** Writes every star's four quad corners at the given half-size. */
  private fillPositions(positions: Float32Array, halfSize: number): void {
    const radius = STARFIELD_CONSTANTS.shellRadius;
    for (let star = 0; star < this.stars.length; star += 1) {
      const d = star * 3;
      const b = star * 6;
      const cx = this.directions[d] * radius;
      const cy = this.directions[d + 1] * radius;
      const cz = this.directions[d + 2] * radius;
      const ux = this.quadBasis[b] * halfSize;
      const uy = this.quadBasis[b + 1] * halfSize;
      const uz = this.quadBasis[b + 2] * halfSize;
      const vx = this.quadBasis[b + 3] * halfSize;
      const vy = this.quadBasis[b + 4] * halfSize;
      const vz = this.quadBasis[b + 5] * halfSize;
      // Corners: center − u − v, + u − v, + u + v, − u + v — the order the
      // quad fan in applyIndices() expects.
      const p = star * 12;
      positions[p] = cx - ux - vx;
      positions[p + 1] = cy - uy - vy;
      positions[p + 2] = cz - uz - vz;
      positions[p + 3] = cx + ux - vx;
      positions[p + 4] = cy + uy - vy;
      positions[p + 5] = cz + uz - vz;
      positions[p + 6] = cx + ux + vx;
      positions[p + 7] = cy + uy + vy;
      positions[p + 8] = cz + uz + vz;
      positions[p + 9] = cx - ux + vx;
      positions[p + 10] = cy - uy + vy;
      positions[p + 11] = cz - uz + vz;
    }
  }

  /**
   * Writes the mesh index buffer for the current density range. A null forward
   * (or cosLimit ≤ -1) means "no culling yet / culling disabled": draw every
   * candidate in storage order. Each kept star contributes its quad's two
   * triangles (fan v0,v1,v2 / v0,v2,v3).
   */
  private applyIndices(forward: Vector3 | null, cosLimit: number): void {
    if (!this.mesh) return;
    const [start, end] = this.densityRange();

    let starIndices: Uint32Array;
    if (forward === null || cosLimit <= -1) {
      starIndices = new Uint32Array(end - start);
      for (let i = 0; i < starIndices.length; i += 1) starIndices[i] = start + i;
    } else {
      starIndices = computeVisibleStarIndices(this.directions, forward, cosLimit, start, end);
    }

    const indices = new Uint32Array(starIndices.length * 6);
    for (let k = 0; k < starIndices.length; k += 1) {
      const v = starIndices[k] * 4;
      const o = k * 6;
      indices[o] = v;
      indices[o + 1] = v + 1;
      indices[o + 2] = v + 2;
      indices[o + 3] = v;
      indices[o + 4] = v + 2;
      indices[o + 5] = v + 3;
    }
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
