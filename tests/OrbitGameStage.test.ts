import { describe, it, expect, beforeAll } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Scene } from '@babylonjs/core/scene';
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
});
