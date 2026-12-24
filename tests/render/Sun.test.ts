/**
 * Integration tests for the Sun class (implementation_plan.md, Render layer
 * → SceneFactory "sun light at Sol") — ported from ../orbit-second-stage
 * (tests/planets/sun.test.ts) minus the engine-package assertions (no
 * GameObject, no SpinComponent). NullEngine + real Scene, same pattern as
 * Starfield.test.ts. Texture loading under NullEngine is async/no-op, so
 * assertions check texture *assignment*, not pixels.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import {
  Sun,
  createSun,
  SUN_CONSTANTS,
  SUN_RADIUS_UNITS,
  SUN_MESH_NAME,
  SUN_MATERIAL_NAME,
  SUN_LIGHT_NAME,
  SUN_GLOW_LAYER_NAME,
} from '../../src/render/Sun.js';

describe('Sun', () => {
  let engine: NullEngine;

  beforeAll(() => {
    engine = new NullEngine();
  });

  describe('happy paths', () => {
    it('builds a textured, self-glowing sun sphere at the origin', () => {
      const scene = new Scene(engine);
      const sun = new Sun(scene);

      const mesh = sun.mesh;
      expect(mesh).not.toBeNull();
      expect(mesh!.name).toBe(SUN_MESH_NAME);
      // .equals() not toEqual: Vector3's internal _isDirty flag differs
      // between freshly constructed and scene-owned vectors.
      expect(mesh!.position.equals(Vector3.Zero())).toBe(true);

      // World-space extent ≈ 2 × 116 units. A 64-segment sphere is inscribed,
      // so the extent lands a hair under the true diameter — allow 1%.
      mesh!.computeWorldMatrix(true);
      const box = mesh!.getBoundingInfo().boundingBox;
      const extent = box.maximumWorld.x - box.minimumWorld.x;
      expect(extent).toBeGreaterThan(SUN_RADIUS_UNITS * 2 * 0.99);
      expect(extent).toBeLessThanOrEqual(SUN_RADIUS_UNITS * 2 + 1e-6);

      const material = mesh!.material as StandardMaterial;
      expect(material.name).toBe(SUN_MATERIAL_NAME);
      expect(material.disableLighting).toBe(true);
      // Texture assignment (not pixels — NullEngine never fetches).
      expect(material.emissiveTexture).not.toBeNull();
      expect(material.emissiveTexture!.name).toContain('2k_sun.jpg');
      expect(material.emissiveColor.r).toBe(1);
      expect(material.emissiveColor.g).toBe(1);
      expect(material.emissiveColor.b).toBe(1);

      sun.dispose();
    });

    it('attaches a PointLight at the origin covering compressed Neptune', () => {
      const scene = new Scene(engine);
      const sun = new Sun(scene);

      const light = sun.light;
      expect(light).not.toBeNull();
      expect(light!.name).toBe(SUN_LIGHT_NAME);
      expect(light!.position.equals(Vector3.Zero())).toBe(true);
      expect(light!.intensity).toBeGreaterThan(0);
      // Compressed Neptune sits at 20,833 units; the light must reach it.
      expect(light!.range).toBeGreaterThanOrEqual(25_000);

      // Registered in the scene under the expected name too.
      expect(scene.getLightByName(SUN_LIGHT_NAME)).toBe(light);

      sun.dispose();
    });

    it('adds a GlowLayer restricted to the sun mesh', () => {
      const scene = new Scene(engine);
      const sun = new Sun(scene);

      // Babylon 9 has no Scene.getEffectLayerByName — effect layers live on
      // scene.effectLayers.
      const layer = scene.effectLayers.find((l) => l.name === SUN_GLOW_LAYER_NAME);
      expect(layer).toBeDefined();
      if (!(layer instanceof GlowLayer)) {
        throw new Error('sunGlowLayer is missing or not a GlowLayer');
      }
      expect(layer.intensity).toBe(SUN_CONSTANTS.glowIntensity);
      // Only the sun blooms — nothing else may join the included list.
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

      sun.dispose();
    });

    it('spins around +Y at spinRate via update(dt), wrapped at 2π', () => {
      const scene = new Scene(engine);
      const sun = new Sun(scene);

      expect(sun.mesh!.rotation.y).toBe(0);
      sun.update(1);
      expect(sun.mesh!.rotation.y).toBeCloseTo(SUN_CONSTANTS.spinRate, 10);

      // A long dt stays bounded: the angle wraps at 2π (same arithmetic the
      // implementation performs, so the match is exact).
      sun.update(1000);
      const expected = (SUN_CONSTANTS.spinRate * 1001) % (Math.PI * 2);
      expect(sun.mesh!.rotation.y).toBe(expected);
      expect(sun.mesh!.rotation.y).toBeGreaterThanOrEqual(0);
      expect(sun.mesh!.rotation.y).toBeLessThan(Math.PI * 2);

      sun.dispose();
    });

    it('createSun factory returns a live sun registered in the scene', () => {
      const scene = new Scene(engine);
      const sun = createSun(scene);

      expect(sun).toBeInstanceOf(Sun);
      expect(scene.getMeshByName(SUN_MESH_NAME)).toBe(sun.mesh);
      expect(scene.getLightByName(SUN_LIGHT_NAME)).toBe(sun.light);

      sun.dispose();
    });
  });

  describe('sad paths', () => {
    it('dispose() is idempotent and tears down mesh, material, texture, light, and glow layer', () => {
      const scene = new Scene(engine);
      const sun = new Sun(scene);
      const mesh = sun.mesh!;
      const material = mesh.material as StandardMaterial;
      const texture = material.emissiveTexture!;
      const light = sun.light!;

      sun.dispose();

      expect(mesh.isDisposed()).toBe(true);
      // dispose(false, true) took the material + emissive texture with it.
      // Babylon 9's Material/Texture have no isDisposed — scene registry
      // removal is the disposal proof (Material.dispose → removeMaterial).
      expect(scene.materials).not.toContain(material);
      expect(scene.textures).not.toContain(texture);
      expect(light.isDisposed()).toBe(true);
      expect(sun.mesh).toBeNull();
      expect(sun.light).toBeNull();
      expect(scene.getMeshByName(SUN_MESH_NAME)).toBeNull();
      expect(scene.getLightByName(SUN_LIGHT_NAME)).toBeNull();
      // Babylon 9's EffectLayer isn't a Node (no isDisposed) — removal from
      // scene.effectLayers is the disposal proof.
      expect(scene.effectLayers.find((l) => l.name === SUN_GLOW_LAYER_NAME)).toBeUndefined();

      // Second call: safe no-op (IStarfield.dispose semantics).
      expect(() => sun.dispose()).not.toThrow();
    });

    it('update() after dispose() is a no-op', () => {
      const scene = new Scene(engine);
      const sun = new Sun(scene);

      sun.dispose();
      expect(() => sun.update(1)).not.toThrow();
      expect(sun.mesh).toBeNull();
    });
  });
});
