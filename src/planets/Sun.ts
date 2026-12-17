import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
// Side-effect import registers the sphere primitive builder on MeshBuilder —
// Babylon 9 tree-shakes it out of the meshBuilder module otherwise (same trap
// documented in src/prototype/QuickScene.ts).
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
import { sunRadiusUnits } from './SolarScale';

/**
 * Public sun contract (mirrors IStarfield's shape from
 * design/implementation_plan_v1.md §5.2): create() builds everything into the
 * scene, getters expose the mesh/light for tests and later phases, dispose()
 * owns teardown.
 */
export interface ISun {
  /** Build the sun sphere + material + point light + glow layer into the scene. */
  create(scene: Scene): void;
  /** The sun sphere mesh (null before create()). */
  readonly mesh: Mesh | null;
  /** The sun's PointLight (null before create()). */
  readonly light: PointLight | null;
  /** Disposes the glow layer, light, and mesh (with material + texture). Idempotent. */
  dispose(): void;
}

/**
 * Tunable constants, exported for tests. lightRange covers compressed Neptune
 * (20,833 units via SolarScale); if real-distance mode ever ships (Neptune
 * real ≈ 749,667 units), this must scale — see
 * design/interstellar_travel_design_notes.md §3.
 */
export const SUN_CONSTANTS = {
  /**
   * Equirectangular sun texture (public/textures, Phase 0.15 asset drop).
   * Relative URL: resolves under Vite dev (public/ at root), the web build
   * (dist/textures/), and Electron's file:// context (Vite base './', Babylon
   * loads image textures through an <img> element).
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
} as const;

/** Mesh/material/light/layer names — asserted by tests. */
export const SUN_MESH_NAME = 'sun';
export const SUN_MATERIAL_NAME = 'sunMaterial';
export const SUN_LIGHT_NAME = 'sunLight';
export const SUN_GLOW_LAYER_NAME = 'sunGlowLayer';

/**
 * The production sun: a textured, self-glowing sphere at the origin plus the
 * scene's primary PointLight (Phase 1.3).
 *
 * Rendering notes:
 * - Emissive-only material (disableLighting) — the sun glows on its own; the
 *   original game drew it flat and untextured (planet.c:204-247, solid
 *   (0.8, 0.8, 0.6)), we upgrade with the 2k sun texture per Kevin.
 * - A GlowLayer blooms the emissive pixels into a halo. It is restricted to
 *   the sun via includedOnlyMeshes because prototype planets carry a 15%
 *   emissive floor (QuickScene.ts) that would otherwise bloom too.
 */
export class Sun implements ISun {
  private _mesh: Mesh | null = null;
  private _light: PointLight | null = null;
  private _glowLayer: GlowLayer | null = null;

  public get mesh(): Mesh | null {
    return this._mesh;
  }

  public get light(): PointLight | null {
    return this._light;
  }

  public create(scene: Scene): void {
    // Idempotent: a second create() is a no-op rather than a mesh/light leak.
    if (this._mesh) return;

    const radius = sunRadiusUnits();
    const mesh = MeshBuilder.CreateSphere(
      SUN_MESH_NAME,
      { diameter: radius * 2, segments: SUN_CONSTANTS.segments },
      scene,
    );

    const material = new StandardMaterial(SUN_MATERIAL_NAME, scene);
    // White emissive color × emissive texture = the texture at full brightness;
    // disableLighting keeps the sun independent of any light rig.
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
    glowLayer.addIncludedOnlyMesh(mesh);

    this._mesh = mesh;
    this._light = light;
    this._glowLayer = glowLayer;
  }

  /** Tears down glow layer → light → mesh (with material + texture). Idempotent. */
  public dispose(): void {
    this._glowLayer?.dispose();
    this._light?.dispose();
    // disposeMaterialAndTextures=true also tears down sunMaterial + the texture.
    this._mesh?.dispose(false, true);
    this._mesh = null;
    this._light = null;
    this._glowLayer = null;
  }
}

/** Factory (mirrors createStarfield): construct, create into the scene, return. */
export function createSun(scene: Scene): ISun {
  const sun = new Sun();
  sun.create(scene);
  return sun;
}
