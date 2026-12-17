import { describe, it, expect, beforeAll } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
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
 * misses in CI) and that the expected meshes and colors exist. The placeholder
 * sun + point light were removed in Phase 1.3 — the production sun
 * (src/planets/Sun.ts) owns the 'sun' mesh now and is covered by
 * tests/planets/sun.test.ts + OrbitGameStage.test.ts. Visual quality is
 * verified manually via `npm run dev`.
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

  // The prototype's placeholder starfield tests were removed in Phase 1.2 —
  // the real starfield (src/planets/Starfield.ts) owns the 'starfield' mesh now
  // and is covered by tests/planets/starfield.test.ts + OrbitGameStage.test.ts.
});
