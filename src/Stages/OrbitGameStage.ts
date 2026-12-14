import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Stage, StageManager } from '@orbit-second-stage/engine';
import { createQuickScene } from '../prototype/QuickScene';

/**
 * Orbit's game stage.
 *
 * Builds the Phase 1.0 prototype solar system (sun, colored planets, wireframe
 * ship, starfield) into a black scene with an orbit-controllable
 * ArcRotateCamera. Stages are designed to be extended; this one exists so the
 * startup pipeline has something concrete to wire into while the actual Orbit
 * gameplay takes shape.
 */
export class OrbitGameStage extends Stage {
  /**
   * Creates a black scene with an ArcRotateCamera and hands it to the base class.
   */
  public async awake(): Promise<void> {
    await super.awake();

    this.scene = new Scene(StageManager.instance.engine);
    this.scene.clearColor = new Color4(0, 0, 0, 1);

    // ArcRotateCamera(alpha, beta, radius, target, scene)
    const camera = new ArcRotateCamera(
      'GameCamera',
      Math.PI / 2, // alpha — rotation around Y axis
      Math.PI / 2, // beta  — polar angle (looking down at origin)
      180, // radius — frames the Neptune ring (150) with margin
      Vector3.Zero(), // target position
      this.scene,
    );
    camera.lowerRadiusLimit = 20;
    camera.upperRadiusLimit = 500;

    // Attach orbit/zoom input so the player can navigate the scene. Guarded:
    // under NullEngine (tests) there is no rendering canvas to attach to.
    // (getRenderingCanvas() lives on the engine, not the Scene, in Babylon 9.)
    const canvas = this.scene.getEngine().getRenderingCanvas();
    if (canvas) {
      camera.attachControl(canvas, true);
    }

    createQuickScene(this.scene);
  }
}
