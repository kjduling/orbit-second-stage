import { describe, it, expect, beforeAll } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import {
  createQuickScene,
  PLANET_SPECS,
  PROTOTYPE_CONSTANTS,
} from '../../src/prototype/QuickScene';

/**
 * Smoke tests for the Phase 1.0 prototype scene.
 *
 * The ticket calls for visual inspection only, but these NullEngine tests prove
 * the scene builds without throwing (catching Babylon 9 side-effect-import
 * misses in CI) and that the expected meshes, colors, light, and star count
 * exist. Visual quality is verified manually via `npm run dev`.
 */
describe('QuickScene', () => {
  let engine: NullEngine;

  beforeAll(() => {
    engine = new NullEngine();
  });

  function buildScene(): Scene {
    const scene = new Scene(engine);
    createQuickScene(scene);
    return scene;
  }

  it('builds the prototype scene without throwing', () => {
    expect(() => buildScene()).not.toThrow();
  });

  it('creates a self-glowing sun at the origin', () => {
    const scene = buildScene();
    const sun = scene.getMeshByName('sun');

    expect(sun).toBeDefined();
    // .equals() not toEqual: Vector3's internal _isDirty flag differs between
    // freshly constructed and scene-owned vectors, breaking deep equality.
    expect(sun!.position.equals(Vector3.Zero())).toBe(true);
    const material = sun?.material as StandardMaterial;
    expect(material.disableLighting).toBe(true);
    expect(
      material.emissiveColor.r + material.emissiveColor.g + material.emissiveColor.b,
    ).toBeGreaterThan(0);
  });

  it('creates one colored planet per spec at its compressed distance', () => {
    const scene = buildScene();

    expect(scene.meshes.filter((m) => m.name.startsWith('planet-'))).toHaveLength(
      PLANET_SPECS.length,
    );

    for (const spec of PLANET_SPECS) {
      const planet = scene.getMeshByName(`planet-${spec.name}`);
      expect(planet, `missing mesh planet-${spec.name}`).toBeDefined();

      const material = planet?.material as StandardMaterial;
      expect(material.diffuseColor.equals(Color3.FromHexString(spec.colorHex))).toBe(true);

      // Position length matches the spec distance (y is always 0).
      expect(planet!.position.length()).toBeCloseTo(spec.distance, 5);
    }
  });

  it('creates a wireframe ship at the configured offset position', () => {
    const scene = buildScene();
    const ship = scene.getMeshByName('ship');

    expect(ship).toBeDefined();
    const { x, y, z } = PROTOTYPE_CONSTANTS.shipPosition;
    expect(ship!.position.equals(new Vector3(x, y, z))).toBe(true);
    expect((ship?.material as StandardMaterial).wireframe).toBe(true);
  });

  it('adds a point light at the sun position', () => {
    const scene = buildScene();
    const light = scene.getLightByName('sunLight');

    // instanceof narrows Light -> PointLight so .position is typed; a plain
    // expect().toBeInstanceOf() would not narrow for TypeScript.
    if (!(light instanceof PointLight)) {
      throw new Error('sunLight is missing or not a PointLight');
    }
    expect(light.position.equals(Vector3.Zero())).toBe(true);
  });

  // The prototype's placeholder starfield tests were removed in Phase 1.2 —
  // the real starfield (src/planets/Starfield.ts) owns the 'starfield' mesh now
  // and is covered by tests/planets/starfield.test.ts + OrbitGameStage.test.ts.
});
