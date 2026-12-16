import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Stage, StageManager } from '@orbit-second-stage/engine';
import { createQuickScene } from '../prototype/QuickScene';
import { createStarfield, type IStarfield } from '../planets/Starfield';

/**
 * Orbit's game stage.
 *
 * Builds the Phase 1.0 prototype solar system (sun, colored planets, wireframe
 * ship) plus the Phase 1.2 real-catalog starfield into a black scene with an
 * orbit-controllable ArcRotateCamera. Stages are designed to be extended; this
 * one exists so the startup pipeline has something concrete to wire into while
 * the actual Orbit gameplay takes shape.
 */
export class OrbitGameStage extends Stage {
  /** Phase 1.2 starfield — created in awake(), driven every frame by lateUpdate(). */
  private starfield: IStarfield | null = null;
  /** The stage camera; kept so lateUpdate() can re-center the star shell. */
  private camera: ArcRotateCamera | null = null;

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

    // Phase 1.2: the real Tycho-2 starfield (dense by default). The shell is
    // centered on the camera and behind-camera stars are culled from the index
    // buffer every frame via lateUpdate(). updateCamera runs once here so the
    // initial index buffer already reflects the starting view.
    this.starfield = createStarfield(this.scene);
    this.camera = camera;
    this.starfield.updateCamera(camera);
  }

  /**
   * Per-frame starfield follow + culling. StageManager's runStageFrame calls
   * earlyUpdate → update → lateUpdate every frame once the stage is started,
   * so this is the engine-sanctioned hook (setUpdateCallback is owned by
   * StageManager for its own render-loop bookkeeping and must not be reused).
   */
  public async lateUpdate(dt: number): Promise<void> {
    await super.lateUpdate(dt);
    if (this.starfield && this.camera) {
      this.starfield.updateCamera(this.camera);
    }
  }

  /** Disposes the starfield before the base class tears down the scene. */
  public async dispose(): Promise<void> {
    this.starfield?.dispose();
    this.starfield = null;
    this.camera = null;
    await super.dispose();
  }
}
