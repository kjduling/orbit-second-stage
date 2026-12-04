import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Scene } from '@babylonjs/core/scene';
import { Stage, StageManager } from '@orbit-second-stage/engine';

/**
 * Orbit's game stage.
 *
 * Right now it is a bare canvas — a black scene with no camera, lights, or
 * GameObjects.  Stages are designed to be extended; this one exists so the
 * startup pipeline has something concrete to wire into while the actual Orbit
 * gameplay takes shape.
 */
export class OrbitGameStage extends Stage {
  /**
   * Creates a black scene and hands it to the base class.
   *
   * No camera or lights are needed yet; the render loop will simply clear to
   * black until something is added.
   */
  public async awake(): Promise<void> {
    await super.awake();

    this.scene = new Scene(StageManager.instance.engine);
    this.scene.clearColor = new Color4(0, 0, 0, 1);
  }
}
