/**
 * Real-catalog starfield (implementation_plan.md, Render layer → Starfield):
 * ~71K Tycho-2 stars rendered as camera-facing quads — one 4-vertex billboard
 * per star, oriented perpendicular to its radial direction so it always faces
 * the camera head-on (the shell is centered on the camera). Quads instead of
 * GL points because WebGPU has no point-size control; quad world size is
 * derived from the target apparent pixel size, so stars look identical on
 * every engine and DPR. Two density levels and behind-camera culling via
 * index-buffer updates.
 *
 * Ported from ../orbit-second-stage (src/planets/Starfield.ts) minus all
 * OrbitGameStage coupling; the pure math lives in StarMath.ts and the
 * contract in IStarfield.ts per docs/coding_standards.md rule 1.
 *
 * Storage invariant (baked into the catalog file and re-applied in the
 * constructor): stars are sorted by magnitude DESCENDING — dimmest first — so
 * the sparse set is a contiguous suffix and the index buffer draws brightest
 * last for depth ordering.
 *
 * @see src/render/StarMath.ts — pure math + constants
 * @see src/render/IStarfield.ts — public contract
 */
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexBuffer } from '@babylonjs/core/Meshes/buffer';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
// Side-effect import registers Ray, which Camera.getForwardRay() needs at
// runtime — Babylon 9 tree-shakes it out otherwise.
import '@babylonjs/core/Culling/ray';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import type { Scene } from '@babylonjs/core/scene';
// The catalog rides along as bundled raw text (vite/client declares `*?raw`
// modules), so it works identically in web dev/build, Electron's file://
// context, and vitest — no runtime fetch. See implementation_plan.md §1.2.
import catalogRaw from '../../data/starfield/stars.csv?raw';
import { Logger } from '../util/Logger.js';
import type { StarDensity } from './StarDensity.js';
import type { StarRecord } from './StarRecord.js';
import type { IStarfield } from './IStarfield.js';
import {
  STARFIELD_CONSTANTS,
  STARFIELD_MATERIAL_NAME,
  STARFIELD_MESH_NAME,
  computeVisibleStarIndices,
  magnitudeToColor,
  parseStarCatalog,
  raDecToUnitVector,
  starQuadHalfSize,
} from './StarMath.js';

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
   * @param stars - Catalog records; defaults to the bundled Tycho-2 catalog.
   * Injected fixtures get the same sort treatment as the generated file.
   */
  constructor(stars: StarRecord[] = parseStarCatalog(catalogRaw)) {
    Logger.trace('Starfield: constructing', { injectedStars: stars.length });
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

    Logger.debug('Starfield: catalog prepared', {
      stars: this.stars.length,
      sparseStars: this.stars.length - this.firstSparseIndex,
    });
  }

  /** {@inheritDoc IStarfield.create} */
  public create(scene: Scene): void {
    Logger.trace('Starfield.create');
    const starCount = this.stars.length;
    const positions = new Float32Array(starCount * 12); // 4 corners × xyz
    const colors = new Float32Array(starCount * 16); // 4 corners × RGBA

    // Data-driven brightness range: stars are sorted dimmest-first, so the
    // extremes are the array ends (brightest star must be RGB(1,1,1)).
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
    // camera's FOV/viewport (callers invoke it immediately after create(),
    // before the first frame, so the placeholder is never actually rendered).
    this.appliedHalfSize = starQuadHalfSize(
      STARFIELD_CONSTANTS.initialFovRad,
      STARFIELD_CONSTANTS.shellRadius,
      STARFIELD_CONSTANTS.apparentSizePx,
      STARFIELD_CONSTANTS.fallbackViewportHeightPx,
    );
    this.fillPositions(positions, this.appliedHalfSize);

    // Empty catalogs still produce a valid (vertex-less) mesh — the sad path
    // requires "renders nothing without crashing".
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

    Logger.debug('Starfield.create: mesh built', {
      stars: starCount,
      density: this.density,
      quadHalfSize: this.appliedHalfSize,
    });
  }

  /** {@inheritDoc IStarfield.setDensity} */
  public setDensity(density: StarDensity): void {
    Logger.debug('Starfield.setDensity', { from: this.density, to: density });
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
    Logger.debug('Starfield.dispose', { hadMesh: this.mesh !== null });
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
    Logger.debug('Starfield.syncStarSize: quad size changed', {
      from: this.appliedHalfSize,
      to: halfSize,
    });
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
    // Per-frame chatter while flying: trace, not debug (coding standards rule 8).
    Logger.trace('Starfield.applyIndices: index buffer rebuilt', {
      drawn: starIndices.length,
      candidates: end - start,
      culled: end - start - starIndices.length,
    });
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
 * Factory: builds the starfield into the scene and returns the live instance.
 * `stars` is injectable for tests; omit it to load the bundled Tycho-2 catalog.
 *
 * @param scene - Target Babylon scene.
 * @param stars - Optional catalog records (test fixtures).
 * @returns The created, live {@link IStarfield}.
 */
export function createStarfield(scene: Scene, stars?: StarRecord[]): IStarfield {
  Logger.trace('createStarfield', { stars: stars?.length });
  const starfield = new Starfield(stars);
  starfield.create(scene);
  return starfield;
}
