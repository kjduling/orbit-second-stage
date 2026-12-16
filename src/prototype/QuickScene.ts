import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
// Side-effect imports register the primitive builders on MeshBuilder. Babylon 9
// tree-shakes them out of the meshBuilder module, so without these the
// CreateSphere/CreateBox calls below throw at runtime (same trap as the
// LoadingScreen/Debug side-effect imports documented in src/Main.ts).
import '@babylonjs/core/Meshes/Builders/sphereBuilder';
import '@babylonjs/core/Meshes/Builders/boxBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';

/**
 * Static spec for one placeholder planet in the Phase 1.0 prototype scene.
 * Exported so tests (and later phases) can assert against the layout data.
 */
export interface PlanetSpec {
  /** Display name; also used as the mesh name prefix ("planet-earth"). */
  name: string;
  /** Diffuse color as a hex string, e.g. '#3b82f6'. */
  colorHex: string;
  /** Compressed orbital distance from the sun (game units, NOT real AU). */
  distance: number;
  /** Sphere radius (game units, exaggerated for visibility). */
  radius: number;
}

/**
 * The eight placeholder planets, Mercury through Neptune. Distances are
 * compressed for readability — real AU ratios would put Neptune 30x farther
 * out than Mercury and read as empty space on screen.
 */
export const PLANET_SPECS: readonly PlanetSpec[] = [
  { name: 'mercury', colorHex: '#9c8e7e', distance: 20, radius: 0.8 },
  { name: 'venus', colorHex: '#e6c229', distance: 30, radius: 1.4 },
  { name: 'earth', colorHex: '#3b82f6', distance: 42, radius: 1.5 },
  { name: 'mars', colorHex: '#d14f2a', distance: 55, radius: 1.1 },
  { name: 'jupiter', colorHex: '#d8ca9d', distance: 80, radius: 4.5 },
  { name: 'saturn', colorHex: '#e3d9b0', distance: 105, radius: 3.8 },
  { name: 'uranus', colorHex: '#7de3f4', distance: 130, radius: 2.6 },
  { name: 'neptune', colorHex: '#4b70dd', distance: 150, radius: 2.5 },
];

/** Tunable constants exported for tests and future phases to build on. */
export const PROTOTYPE_CONSTANTS = {
  sunRadius: 8,
  sunColorHex: '#ffcc33',
  /** Ship sits slightly off-origin so it never intersects the sun at world origin. */
  shipPosition: { x: 0, y: 2, z: 16 },
} as const;

/** Golden angle in radians — spreads planets around the sun without lining them up. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Glowing yellow sphere at the world origin — the solar system's center. */
function createSun(scene: Scene): Mesh {
  const sun = MeshBuilder.CreateSphere(
    'sun',
    { diameter: PROTOTYPE_CONSTANTS.sunRadius * 2 },
    scene,
  );
  const material = new StandardMaterial('sunMaterial', scene);
  // Emissive-only: the sun glows on its own and needs no light to be visible.
  material.emissiveColor = Color3.FromHexString(PROTOTYPE_CONSTANTS.sunColorHex);
  material.disableLighting = true;
  sun.material = material;
  return sun;
}

/** Eight colored spheres at compressed distances, spread around the sun. */
function createPlanets(scene: Scene): Mesh[] {
  return PLANET_SPECS.map((spec, index) => {
    const angle = index * GOLDEN_ANGLE;
    const planet = MeshBuilder.CreateSphere(
      `planet-${spec.name}`,
      { diameter: spec.radius * 2, segments: 16 },
      scene,
    );
    planet.position = new Vector3(
      Math.cos(angle) * spec.distance,
      0,
      Math.sin(angle) * spec.distance,
    );

    const material = new StandardMaterial(`planetMaterial-${spec.name}`, scene);
    const diffuse = Color3.FromHexString(spec.colorHex);
    material.diffuseColor = diffuse;
    // Small emissive floor (~15%) so night sides never go pitch black while
    // the point-light rig is still being tuned.
    material.emissiveColor = diffuse.scale(0.15);
    planet.material = material;
    return planet;
  });
}

/** Wireframe box standing in for the player ship until Phase 1.4's real model. */
function createShip(scene: Scene): Mesh {
  const { x, y, z } = PROTOTYPE_CONSTANTS.shipPosition;
  // Elongated along +Z so "forward" reads clearly once Phase 1.7 wires orientation.
  const ship = MeshBuilder.CreateBox('ship', { width: 1, height: 0.5, depth: 2 }, scene);
  ship.position = new Vector3(x, y, z);

  const material = new StandardMaterial('shipMaterial', scene);
  material.wireframe = true;
  material.emissiveColor = new Color3(1, 1, 1);
  material.disableLighting = true;
  ship.material = material;
  return ship;
}

/** Point light at the sun's position so planet day sides are lit. */
function createSunLight(scene: Scene): PointLight {
  const light = new PointLight('sunLight', Vector3.Zero(), scene);
  // Generous range + intensity so Neptune at 150 units still catches light;
  // exact tuning happens at the browser-verification gate.
  light.intensity = 3;
  light.range = 1000;
  return light;
}

/**
 * Builds the Phase 1.0 prototype solar system into an existing scene: sun,
 * eight colored planets, wireframe ship, and a point light at the sun. This is
 * deliberately throwaway scaffolding — Phases 1.2–3.x replace these placeholder
 * meshes one by one (see implementation_plan.md §9). The prototype's 500-point
 * placeholder starfield was removed in Phase 1.2; the real starfield lives in
 * src/planets/Starfield.ts and is created by OrbitGameStage.
 */
export function createQuickScene(scene: Scene): void {
  createSun(scene);
  createPlanets(scene);
  createShip(scene);
  createSunLight(scene);
}
