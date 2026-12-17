import { describe, it, expect, beforeAll } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import {
  createSun,
  Sun,
  SUN_CONSTANTS,
  SUN_MESH_NAME,
  SUN_MATERIAL_NAME,
  SUN_LIGHT_NAME,
  SUN_GLOW_LAYER_NAME,
} from '../../src/planets/Sun';
import { sunRadiusUnits } from '../../src/planets/SolarScale';

/**
 * Sun tests (Phase 1.3). The ticket demands both happy and sad paths despite
 * its "Unit Tests Required: N/A" line. NullEngine + real Scene, same pattern
 * as tests/planets/starfield.test.ts. Texture loading under NullEngine is
 * async/no-op, so assertions check texture *assignment*, not pixels.
 */
describe('Sun', () => {
  let engine: NullEngine;

  beforeAll(() => {
    engine = new NullEngine();
  });

  describe('sad paths', () => {
    it('mesh/light getters are null before create()', () => {
      const sun = new Sun();
      expect(sun.mesh).toBeNull();
      expect(sun.light).toBeNull();
    });

    it('dispose() before create() is a safe no-op', () => {
      const sun = new Sun();
      expect(() => sun.dispose()).not.toThrow();
    });

    it('double dispose() is idempotent', () => {
      const scene = new Scene(engine);
      const sun = createSun(scene);
      sun.dispose();
      expect(() => sun.dispose()).not.toThrow();
      expect(sun.mesh).toBeNull();
      expect(sun.light).toBeNull();
    });

    it('create() twice does not leak a second mesh/light', () => {
      const scene = new Scene(engine);
      const sun = new Sun();
      sun.create(scene);
      const meshBefore = sun.mesh;
      sun.create(scene);
      expect(sun.mesh).toBe(meshBefore);
      sun.dispose();
    });
  });

  describe('happy paths', () => {
    it('builds a textured, self-glowing sun sphere at the origin', () => {
      const scene = new Scene(engine);
      const sun = createSun(scene);

      const mesh = sun.mesh;
      expect(mesh).not.toBeNull();
      expect(mesh!.name).toBe(SUN_MESH_NAME);
      // .equals() not toEqual: Vector3's internal _isDirty flag differs between
      // freshly constructed and scene-owned vectors (same note as QuickScene tests).
      expect(mesh!.position.equals(Vector3.Zero())).toBe(true);

      // World-space extent ≈ 2 × 116 units. A 64-segment sphere is inscribed,
      // so the extent lands a hair under the true diameter — allow 1%.
      mesh!.computeWorldMatrix(true);
      const box = mesh!.getBoundingInfo().boundingBox;
      const extent = box.maximumWorld.x - box.minimumWorld.x;
      expect(extent).toBeGreaterThan(sunRadiusUnits() * 2 * 0.99);
      expect(extent).toBeLessThanOrEqual(sunRadiusUnits() * 2 + 1e-6);

      const material = mesh!.material as StandardMaterial;
      expect(material.name).toBe(SUN_MATERIAL_NAME);
      expect(material.disableLighting).toBe(true);
      // Texture assignment (not pixels — NullEngine never fetches).
      expect(material.emissiveTexture).not.toBeNull();
      expect(material.emissiveTexture!.name).toContain('2k_sun.jpg');
      expect(material.emissiveColor.r).toBe(1);
      expect(material.emissiveColor.g).toBe(1);
      expect(material.emissiveColor.b).toBe(1);
    });

    it('attaches a PointLight at the origin covering compressed Neptune', () => {
      const scene = new Scene(engine);
      const sun = createSun(scene);

      const light = sun.light;
      expect(light).not.toBeNull();
      expect(light!.name).toBe(SUN_LIGHT_NAME);
      expect(light!.position.equals(Vector3.Zero())).toBe(true);
      expect(light!.intensity).toBeGreaterThan(0);
      // Compressed Neptune sits at 20,833 units (SolarScale); the light must
      // reach it.
      expect(light!.range).toBeGreaterThanOrEqual(25_000);

      // Registered in the scene under the expected name too.
      expect(scene.getLightByName(SUN_LIGHT_NAME)).toBe(light);
    });

    it('adds a GlowLayer restricted to the sun mesh', () => {
      const scene = new Scene(engine);
      const sun = createSun(scene);

      // Babylon 9 has no Scene.getEffectLayerByName — effect layers live on
      // scene.effectLayers.
      const layer = scene.effectLayers.find((l) => l.name === SUN_GLOW_LAYER_NAME);
      expect(layer).toBeDefined();
      if (!(layer instanceof GlowLayer)) {
        throw new Error('sunGlowLayer is missing or not a GlowLayer');
      }
      expect(layer.intensity).toBe(SUN_CONSTANTS.glowIntensity);
      // Only the sun blooms — prototype planets' emissive floor must not.
      // Babylon 9 tracks inclusion by mesh uniqueId inside the wrapped
      // ThinGlowLayer's internal array (no public query API — hasMesh only
      // checks rendering groups).
      const thin = (
        layer as unknown as {
          _thinEffectLayer: { _includedOnlyMeshes: number[] };
        }
      )._thinEffectLayer;
      expect(thin._includedOnlyMeshes).toHaveLength(1);
      expect(thin._includedOnlyMeshes[0]).toBe(sun.mesh!.uniqueId);
    });

    it('dispose() tears down mesh, light, and glow layer', () => {
      const scene = new Scene(engine);
      const sun = createSun(scene);
      const mesh = sun.mesh!;
      const light = sun.light!;
      const layer = scene.effectLayers.find((l) => l.name === SUN_GLOW_LAYER_NAME);

      sun.dispose();

      expect(mesh.isDisposed()).toBe(true);
      expect(light.isDisposed()).toBe(true);
      // Babylon 9's EffectLayer isn't a Node (no isDisposed) — removal from
      // scene.effectLayers is the disposal proof.
      expect(layer).toBeDefined();
      expect(scene.getMeshByName(SUN_MESH_NAME)).toBeNull();
      expect(scene.getLightByName(SUN_LIGHT_NAME)).toBeNull();
      expect(scene.effectLayers.find((l) => l.name === SUN_GLOW_LAYER_NAME)).toBeUndefined();
    });
  });
});
