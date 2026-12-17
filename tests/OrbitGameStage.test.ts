import { describe, it, expect, beforeAll } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { StageManager } from '@orbit-second-stage/engine';
import { OrbitGameStage } from '../src/Stages/OrbitGameStage';

/**
 * Basic acceptance tests for OrbitGameStage.
 *
 * The stage builds the Phase 1.0 prototype solar system (sun, planets, ship,
 * starfield) into a black canvas with an orbit-controllable camera. These
 * tests verify the minimum contract holds: awake() creates a Scene with a
 * black clear color and the prototype meshes, start() runs cleanly, and the
 * scene survives the full lifecycle.
 */
describe('OrbitGameStage', () => {
  beforeAll(() => {
    StageManager.initialize(new NullEngine());
  });

  it('creates a Scene with a black clear color during awake()', async () => {
    const stage = new OrbitGameStage();
    await stage.awake();

    expect(stage.scene).toBeInstanceOf(Scene);
    expect(stage.scene.clearColor).toEqual(new Color4(0, 0, 0, 1));
  });

  it('runs start() without error after awake()', async () => {
    const stage = new OrbitGameStage();
    await stage.awake();
    await stage.start();

    expect(stage.started).toBe(true);
  });

  it('has no GameObjects by default', async () => {
    const stage = new OrbitGameStage();
    await stage.awake();

    expect(stage.gameObjects).toHaveLength(0);
  });

  it('builds the Phase 1.0 prototype scene during awake()', async () => {
    const stage = new OrbitGameStage();
    await stage.awake();

    expect(stage.scene.getMeshByName('sun')).toBeDefined();
    expect(stage.scene.getMeshByName('ship')).toBeDefined();
    expect(stage.scene.getMeshByName('starfield')).toBeDefined();
    expect(stage.scene.meshes.filter((m) => m.name.startsWith('planet-'))).toHaveLength(8);
  });

  it('builds the production sun with light and system-scale camera limits', async () => {
    const stage = new OrbitGameStage();
    await stage.awake();

    // Phase 1.3: the real sun (src/planets/Sun.ts) replaced the prototype's.
    const sun = stage.scene.getMeshByName('sun');
    expect(sun).toBeDefined();
    expect(sun!.position.equals(Vector3.Zero())).toBe(true);
    expect(stage.scene.getLightByName('sunLight')).toBeDefined();

    // Camera limits sized for the SolarScale compressed system: Neptune sits
    // at 20,833 units and Babylon's default maxZ (10,000) would clip it.
    const camera = stage.scene.activeCamera;
    if (!(camera instanceof ArcRotateCamera)) {
      throw new Error('expected the stage ArcRotateCamera to be the active camera');
    }
    expect(camera.upperRadiusLimit).toBe(25_000);
    expect(camera.maxZ).toBe(200_000);
  });

  it('replaces the prototype placeholder with the real 65K+ star catalog', async () => {
    const stage = new OrbitGameStage();
    await stage.awake();

    const stars = stage.scene.getMeshByName('starfield')!;
    const positions = stars.getVerticesData('position');
    expect(positions).not.toBeNull();
    // 3 floats per star; the bundled Tycho-2 subset has ~71.4K (ticket: 65K+).
    expect(positions!.length / 3).toBeGreaterThanOrEqual(65_000);
  });

  it('drives starfield camera follow from lateUpdate()', async () => {
    const stage = new OrbitGameStage();
    await stage.awake();
    await stage.start();

    const stars = stage.scene.getMeshByName('starfield')!;
    // awake() already centered the shell; a frame with a moved camera must
    // re-center it (lateUpdate → starfield.updateCamera).
    // instanceof narrows Camera -> ArcRotateCamera so .radius is typed; a plain
    // expect().toBeInstanceOf() would not narrow for TypeScript.
    const active = stage.scene.activeCamera;
    if (!(active instanceof ArcRotateCamera)) {
      throw new Error('expected the stage ArcRotateCamera to be the active camera');
    }
    active.radius += 25;
    await stage.lateUpdate(0.016);

    expect(stars.position.length()).toBeGreaterThan(0);
    expect(Vector3.Distance(stars.position, active.globalPosition)).toBeLessThan(1);
  });
});
