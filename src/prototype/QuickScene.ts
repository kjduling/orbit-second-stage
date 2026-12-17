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
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Scene } from '@babylonjs/core/scene';
import { planetDistanceUnits } from '../planets/SolarScale';

/**
 * Static spec for one placeholder planet in the Phase 1.0 prototype scene.
 * Exported so tests (and later phases) can assert against the layout data.
 */
export interface PlanetSpec {
  /** Display name; also used as the mesh name prefix ("planet-earth"). */
  name: string;
  /** Diffuse color as a hex string, e.g. '#3b82f6'. */
  colorHex: string;
  /**
   * Orbital distance from the sun in game units — the original Orbit game's
   * compressed table via SolarScale (NOT real AU).
   */
  distance: number;
  /** Sphere radius (game units, exaggerated for visibility until Phase 3.2). */
  radius: number;
}

/**
 * The eight placeholder planets, Mercury through Neptune. Distances come from
 * SolarScale's compressed table — the same hand-tuned compression the original
 * Orbit game shipped as default (`realdistances = 0`), so the system reads as
 * a solar system instead of empty space. Radii stay exaggerated placeholders;
 * Phase 3.2 replaces them with true-scale rendering + distance LOD.
 */
export const PLANET_SPECS: readonly PlanetSpec[] = [
  { name: 'mercury', colorHex: '#9c8e7e', distance: planetDistanceUnits('mercury'), radius: 0.8 },
  { name: 'venus', colorHex: '#e6c229', distance: planetDistanceUnits('venus'), radius: 1.4 },
  { name: 'earth', colorHex: '#3b82f6', distance: planetDistanceUnits('earth'), radius: 1.5 },
  { name: 'mars', colorHex: '#d14f2a', distance: planetDistanceUnits('mars'), radius: 1.1 },
  { name: 'jupiter', colorHex: '#d8ca9d', distance: planetDistanceUnits('jupiter'), radius: 4.5 },
  { name: 'saturn', colorHex: '#e3d9b0', distance: planetDistanceUnits('saturn'), radius: 3.8 },
  { name: 'uranus', colorHex: '#7de3f4', distance: planetDistanceUnits('uranus'), radius: 2.6 },
  { name: 'neptune', colorHex: '#4b70dd', distance: planetDistanceUnits('neptune'), radius: 2.5 },
];

/** Tunable constants exported for tests and future phases to build on. */
export const PROTOTYPE_CONSTANTS = {
  /**
   * Ship sits between the sun's surface (116 units via SolarScale) and
   * Mercury's compressed orbit (965) so it never intersects the sun.
   */
  shipPosition: { x: 0, y: 2, z: 200 },
} as const;

/** Golden angle in radians — spreads planets around the sun without lining them up. */
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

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

/**
 * Builds the Phase 1.0 prototype solar system into an existing scene: eight
 * colored planets and the wireframe ship. This is deliberately throwaway
 * scaffolding — Phases 1.2–3.x replace these placeholder meshes one by one
 * (see implementation_plan.md §9). The real sun + point light live in
 * src/planets/Sun.ts (Phase 1.3) and the real starfield in
 * src/planets/Starfield.ts (Phase 1.2); OrbitGameStage creates both.
 */
export function createQuickScene(scene: Scene): void {
  createPlanets(scene);
  createShip(scene);
}
