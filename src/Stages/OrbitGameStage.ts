import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Stage, StageManager } from '@orbit-second-stage/engine';

/**
 * Orbit's game stage.
 *
 * Starts as a black scene with an ArcRotateCamera so the player can see and
 * navigate the world.  Stages are designed to be extended; this one exists so
 * the startup pipeline has something concrete to wire into while the actual
 * Orbit gameplay takes shape.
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
    new ArcRotateCamera(
      'GameCamera',
      Math.PI / 2, // alpha — rotation around Y axis
      Math.PI / 2, // beta  — polar angle (looking down at origin)
      10, // radius — distance from target
      Vector3.Zero(), // target position
      this.scene,
    );
  }
}
