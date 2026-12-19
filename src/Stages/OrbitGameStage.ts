import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Stage, StageManager } from '@orbit-second-stage/engine';
import { createQuickScene } from '../prototype/QuickScene';
import { createStarfield, type IStarfield } from '../planets/Starfield';
import { createSun, type ISun } from '../planets/Sun';
import { createHud, type IHud } from '../hud/Hud';
import type { RadarBlip } from '../hud/HudState';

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
  /** Phase 1.3 production sun — textured glowing sphere + the scene's PointLight. */
  private sun: ISun | null = null;
  /** The stage camera; kept so lateUpdate() can re-center the star shell. */
  private camera: ArcRotateCamera | null = null;
  /** First-pass HUD overlay (radar, bars, briefing) — Phase 7 replaces the feed. */
  private hud: IHud | null = null;

  /**
   * Creates a black scene with an ArcRotateCamera and hands it to the base class.
   */
  public async awake(): Promise<void> {
    await super.awake();

    this.scene = new Scene(StageManager.instance.engine);
    this.scene.clearColor = new Color4(0, 0, 0, 1);

    // ArcRotateCamera(alpha, beta, radius, target, scene)
    // Focused on Earth (not the sun) so the opening view frames the ship's
    // neighborhood — matching the original game's Mars-run briefing context.
    const earth = this.scene.getMeshByName('planet-earth');
    const camera = new ArcRotateCamera(
      'GameCamera',
      Math.PI / 2, // alpha — rotation around Y axis
      Math.PI / 2, // beta  — polar angle (looking down at origin)
      1_500, // radius — pulled back so Earth + inner-system context fit the frame
      earth ? earth.position.clone() : Vector3.Zero(), // target position
      this.scene,
    );
    // Limits sized for the SolarScale compressed system: stay outside the
    // sun's 116-unit surface; frame compressed Neptune at 20,833 units.
    camera.lowerRadiusLimit = 130;
    camera.upperRadiusLimit = 25_000;
    // Babylon's default maxZ (10,000) would depth-clip Neptune — raise it.
    camera.maxZ = 200_000;

    // Attach orbit/zoom input so the player can navigate the scene. Guarded:
    // under NullEngine (tests) there is no rendering canvas to attach to.
    // (getRenderingCanvas() lives on the engine, not the Scene, in Babylon 9.)
    const canvas = this.scene.getEngine().getRenderingCanvas();
    if (canvas) {
      camera.attachControl(canvas, true);
    }

    createQuickScene(this.scene);

    // Phase 1.3: the production sun (textured, glowing, + PointLight) replaces
    // the prototype's placeholder sun/light.
    this.sun = createSun(this.scene);

    // Phase 1.2: the real Tycho-2 starfield (dense by default). The shell is
    // centered on the camera and behind-camera stars are culled from the index
    // buffer every frame via lateUpdate(). updateCamera runs once here so the
    // initial index buffer already reflects the starting view.
    this.starfield = createStarfield(this.scene);
    this.camera = camera;
    this.starfield.updateCamera(camera);

    // First-pass HUD overlay (Babylon GUI fullscreen texture — no camera
    // parenting needed). Phase 7 tickets replace the placeholder state feed
    // in lateUpdate() with real ECS reads.
    this.hud = createHud(this.scene);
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
    this.hud?.update(this.buildHudState());
  }

  /**
   * Placeholder HUD state until the flight/shield/weapon systems exist:
   * planets plotted from their scene positions relative to the ship, plus
   * static throttle/shield/velocity/briefing values matching the original
   * game's opening screenshot.
   *
   * @returns The placeholder HUD snapshot for this frame.
   */
  private buildHudState() {
    const ship = this.scene.getMeshByName('ship');
    const shipPos = ship?.position ?? Vector3.Zero();
    const blips: RadarBlip[] = [];
    for (const mesh of this.scene.meshes) {
      if (!mesh.name.startsWith('planet-')) continue;
      blips.push({
        color: '#4b70dd',
        x: mesh.position.x - shipPos.x,
        z: mesh.position.z - shipPos.z,
      });
    }
    return {
      throttle: 0.35,
      shield: 1,
      // 257 km/s forward matches the original game's reference screenshot
      // (green bar + "257" readout) so the visual pass can be compared 1:1.
      velocityKms: 257,
      weaponName: 'PhotonRay',
      // Briefing text arrives with the mission loader (Phase 4/7.9); empty for now.
      briefing: '',
      blips,
    };
  }

  /** Disposes the sun, starfield, and HUD before the base class tears down the scene. */
  public async dispose(): Promise<void> {
    this.sun?.dispose();
    this.sun = null;
    this.starfield?.dispose();
    this.starfield = null;
    this.hud?.dispose();
    this.hud = null;
    this.camera = null;
    await super.dispose();
  }
}
