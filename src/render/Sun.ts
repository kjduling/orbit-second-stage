/**
 * The production sun (implementation_plan.md, Render layer → SceneFactory
 * "sun light (LIGHT0 at Sol)"): a textured, self-glowing sphere at the origin
 * plus the scene's primary PointLight, ported from ../orbit-second-stage
 * (src/planets/Sun.ts).
 *
 * ZERO engine imports: the example's IS-A-GameObject base class and
 * SpinComponent lived in the dropped @orbit-second-stage/engine package
 * (Kevin, 2026-12-23). What remains is the render recipe itself — sphere,
 * emissive material, PointLight, GlowLayer — with the spin folded into
 * {@link Sun.update} and lifecycle in a synchronous, idempotent `dispose()`
 * matching IStarfield.
 *
 * Rendering notes (ported rationale):
 * - Emissive-only material (disableLighting) — the sun glows on its own; the
 *   original game drew it flat and untextured (planet.c:204-247, solid
 *   (0.8, 0.8, 0.6), spec §25 quirk 13 special-cases planet[0]), upgraded
 *   with the 2k sun texture per Kevin.
 * - A GlowLayer blooms the emissive pixels into a halo, restricted to the sun
 *   via includedOnlyMeshes so nothing else (star quads, future planets) ever
 *   blooms by accident.
 * - The sphere rotates directly instead of hanging under a TransformNode: the
 *   sun is planet[0] — fixed at Sol, never orbits — so there is no transform
 *   for a future orbit component to own (the example's indirection existed
 *   for that seam; it has no analogue here).
 *
 * Babylon 9 traps (documented in ../orbit-second-stage): the sphere builder
 * needs its side-effect import or MeshBuilder tree-shakes it out, and Texture
 * lives under Materials/Textures/ (capital T).
 *
 * @see src/render/ISun.ts — public contract
 */
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
// Side-effect import registers the sphere primitive builder on MeshBuilder —
// Babylon 9 tree-shakes it out of the meshBuilder module otherwise.
import '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
// Babylon 9 moved Texture under Materials/Textures/ (capital T) — the old
// Materials/texture subpath no longer resolves under Vite.
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { Logger } from '../util/Logger.js';
import type { ISun } from './ISun.js';

/**
 * Tunable constants, exported for tests. lightRange covers compressed Neptune
 * (20,833 game units); if real-distance mode ever ships (Neptune real ≈
 * 749,667 units), this must scale.
 */
export const SUN_CONSTANTS = {
  /**
   * Equirectangular sun texture (public/textures). Relative URL: resolves
   * under Vite dev (public/ at root), the web build (dist/textures/), and
   * Electron's file:// context (Vite base './', Babylon loads image textures
   * through an <img> element).
   */
  textureUrl: 'textures/2k_sun.jpg',
  /** Sphere tessellation — smooth limb at close camera range. */
  segments: 64,
  /** GlowLayer bloom strength — the "definitely bright" halo (Kevin, 2026-12-16). */
  glowIntensity: 1.5,
  /** PointLight intensity; tuned at the browser visual gate. */
  lightIntensity: 3,
  /** PointLight range in game units (see note above). */
  lightRange: 30_000,
  /**
   * Spin rate in radians/second — one full rotation per 60 s. The real Sun
   * rotates once per ~25 days (equatorial sidereal); there is no in-game time
   * scale yet, so this is tuned for visible texture motion. When a mission
   * time scale lands, derive this from it instead.
   */
  spinRate: (2 * Math.PI) / 60,
  /** IAU nominal solar radius in km (planet.c:362). */
  sunRadiusKm: 696_000,
  /** Radius scale: units = km / kmToUnits1 (orbit.h:911, KM_TO_UNITS1). */
  kmToUnits1: 6000,
} as const;

/**
 * The sun's radius in game units — 696,000 km / 6000 = 116 (planet.c:362).
 * Exported for tests and for the preview camera to park itself outside.
 */
export const SUN_RADIUS_UNITS = SUN_CONSTANTS.sunRadiusKm / SUN_CONSTANTS.kmToUnits1;

/** Mesh/material/light/layer names — asserted by tests. */
export const SUN_MESH_NAME = 'sun';
export const SUN_MATERIAL_NAME = 'sunMaterial';
export const SUN_LIGHT_NAME = 'sunLight';
export const SUN_GLOW_LAYER_NAME = 'sunGlowLayer';

/**
 * The sun: textured emissive sphere + PointLight + restricted GlowLayer,
 * built into the scene by the constructor (construction is creation — there
 * is no separate create() phase, mirroring the ../orbit-second-stage design).
 * Per-frame spin arrives via {@link update}; teardown via {@link dispose}.
 */
export class Sun implements ISun {
  private _mesh: Mesh | null = null;
  private _light: PointLight | null = null;
  private _glowLayer: GlowLayer | null = null;

  /**
   * Builds the sphere, emissive material, PointLight, and GlowLayer into the
   * scene — construction is creation, so there is no separate create() phase.
   *
   * @param scene - The Babylon.js scene to build into.
   */
  public constructor(scene: Scene) {
    Logger.trace('Sun: constructing');
    const radius = SUN_RADIUS_UNITS;
    const mesh = MeshBuilder.CreateSphere(
      SUN_MESH_NAME,
      { diameter: radius * 2, segments: SUN_CONSTANTS.segments },
      scene,
    );

    const material = new StandardMaterial(SUN_MATERIAL_NAME, scene);
    // White emissive color × emissive texture = the texture at full
    // brightness; disableLighting keeps the sun independent of any light rig.
    material.emissiveTexture = new Texture(SUN_CONSTANTS.textureUrl, scene);
    material.emissiveColor = Color3.White();
    material.disableLighting = true;
    mesh.material = material;

    const light = new PointLight(SUN_LIGHT_NAME, Vector3.Zero(), scene);
    light.intensity = SUN_CONSTANTS.lightIntensity;
    light.range = SUN_CONSTANTS.lightRange;

    const glowLayer = new GlowLayer(SUN_GLOW_LAYER_NAME, scene);
    glowLayer.intensity = SUN_CONSTANTS.glowIntensity;
    // Babylon 9 replaced the includedOnlyMeshes array property with this
    // method (the list lives in the wrapped ThinGlowLayer, keyed by uniqueId).
    // Only the sun blooms — star quads and future emissive floors must not.
    glowLayer.addIncludedOnlyMesh(mesh);

    this._mesh = mesh;
    this._light = light;
    this._glowLayer = glowLayer;

    Logger.debug('Sun: built', {
      radiusUnits: radius,
      segments: SUN_CONSTANTS.segments,
      lightRange: SUN_CONSTANTS.lightRange,
    });
  }

  /** {@inheritDoc ISun.mesh} */
  public get mesh(): Mesh | null {
    return this._mesh;
  }

  /** {@inheritDoc ISun.light} */
  public get light(): PointLight | null {
    return this._light;
  }

  /** {@inheritDoc ISun.update} */
  public update(dtSeconds: number): void {
    if (!this._mesh) return;
    const TWO_PI = Math.PI * 2;
    // Spin around +Y, wrapped at 2π so the angle stays bounded no matter how
    // long the app runs (SpinComponent semantics, minus the component).
    this._mesh.rotation.y = (this._mesh.rotation.y + SUN_CONSTANTS.spinRate * dtSeconds) % TWO_PI;
    Logger.trace('Sun.update', { rotationY: this._mesh.rotation.y });
  }

  /** {@inheritDoc ISun.dispose} */
  public dispose(): void {
    Logger.debug('Sun.dispose', { hadMesh: this._mesh !== null });
    // Glow layer → light → mesh. dispose(false, true) also tears down
    // sunMaterial and its texture. Every step is null-guarded, so a second
    // call is a safe no-op (IStarfield.dispose semantics).
    this._glowLayer?.dispose();
    this._light?.dispose();
    this._mesh?.dispose(false, true);
    this._mesh = null;
    this._light = null;
    this._glowLayer = null;
  }
}

/**
 * Factory: builds the sun into the scene and returns the live instance
 * (createStarfield pattern — construction is creation, so the factory is a
 * one-liner over the constructor).
 *
 * @param scene - Target Babylon scene.
 * @returns The created, live {@link ISun}.
 */
export function createSun(scene: Scene): ISun {
  Logger.trace('createSun');
  return new Sun(scene);
}
