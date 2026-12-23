/**
 * Scene scaffolding helpers (implementation_plan.md, Render layer →
 * SceneFactory).
 *
 * Current scope: a free-fly preview camera (WASD/arrow keys + pointer-lock
 * mouse look) and a placeholder hemispheric light — just enough scaffolding to
 * eyeball the starfield in the browser. The full SceneFactory from the plan
 * (player-relative view/up/right basis, sun light at Sol, explosion light
 * pool, clipping planes) grows here in later phases; the flight input layer
 * (src/input/) will eventually supersede the camera's built-in controls.
 *
 * @see src/render/Starfield.ts — the content this scaffolding exists to show
 */
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Scene } from '@babylonjs/core/scene';
import { Logger } from '../util/Logger.js';

/**
 * Names and tunables for the preview rig, exported for tests and future
 * phases to build on.
 */
export const PREVIEW_CONSTANTS = {
  /** Name of the preview FreeCamera. */
  cameraName: 'previewCamera',
  /** Name of the placeholder hemispheric light. */
  lightName: 'previewLight',
  /**
   * Camera start position (game units) — 600 units from Sol down -Z, facing
   * the sun at the origin (Babylon's default camera forward is +Z). Well
   * outside the sun's 116-unit radius (SUN_RADIUS_UNITS) with the disc at a
   * comfortable ~22° for the browser visual gate (Kevin, 2026-12-23); the
   * star shell follows the camera, so stars are visible from anywhere.
   */
  cameraStart: { x: 0, y: 0, z: -600 },
  /** Babylon movement speed; the star shell follows the camera, so this only
   *  affects how fast culling regions sweep. */
  cameraSpeed: 10,
  /**
   * DOM `keyCode` values for movement — Babylon 9's FreeCameraKeyboardMoveInput
   * matches on `evt.keyCode` (not `event.code`), so W/A/S/D map to their
   * classic key codes alongside the arrow keys.
   */
  keyCodes: {
    up: [38, 87], // ArrowUp, W
    down: [40, 83], // ArrowDown, S
    left: [37, 65], // ArrowLeft, A
    right: [39, 68], // ArrowRight, D
  },
  /** Placeholder light intensity — starfield material is unlit, so this only
   *  matters once lit meshes (planets, ships) arrive. */
  lightIntensity: 0.6,
} as const;

/**
 * Creates the preview FreeCamera at the origin and wires its controls:
 * WASD/arrow-key flight plus click-to-pointer-lock mouse look (Babylon's
 * FreeCameraMouseInput reads `movementX/Y` natively once
 * `engine.isPointerLock` is set by the browser's pointerlockchange event).
 *
 * Without a rendering canvas (NullEngine in tests) the camera is still
 * created and configured, but controls are not attached.
 *
 * @param scene - Scene the camera belongs to.
 * @returns The configured FreeCamera.
 */
export function createPreviewCamera(scene: Scene): FreeCamera {
  Logger.trace('SceneFactory.createPreviewCamera');
  const { cameraStart } = PREVIEW_CONSTANTS;
  const camera = new FreeCamera(
    PREVIEW_CONSTANTS.cameraName,
    new Vector3(cameraStart.x, cameraStart.y, cameraStart.z),
    scene,
  );
  camera.speed = PREVIEW_CONSTANTS.cameraSpeed;
  camera.keysUp = [...PREVIEW_CONSTANTS.keyCodes.up];
  camera.keysDown = [...PREVIEW_CONSTANTS.keyCodes.down];
  camera.keysLeft = [...PREVIEW_CONSTANTS.keyCodes.left];
  camera.keysRight = [...PREVIEW_CONSTANTS.keyCodes.right];

  const canvas = scene.getEngine().getRenderingCanvas();
  if (!canvas) {
    // NullEngine/tests: no DOM to attach listeners to.
    Logger.debug('SceneFactory: no rendering canvas — preview controls not attached');
    return camera;
  }

  camera.attachControl(true);
  canvas.addEventListener('click', () => {
    Logger.debug('SceneFactory: canvas clicked — requesting pointer lock');
    // Chrome returns a promise here and rejects it when the document is not
    // focused (or the browser refuses the lock); swallow it with a warning so
    // it never becomes an unhandled rejection.
    const result = canvas.requestPointerLock() as unknown;
    if (result instanceof Promise) {
      result.catch((reason: unknown) => {
        Logger.warn('SceneFactory: pointer lock request rejected', reason);
      });
    }
  });
  Logger.debug('SceneFactory: preview controls attached', {
    keys: 'WASD + arrows',
    mouse: 'click for pointer lock',
  });
  return camera;
}

/**
 * Creates the placeholder hemispheric light. The starfield material is
 * unlit (`disableLighting`), so this light exists for the meshes that come
 * later (planets, ships); the real sun light (LIGHT0 at Sol) replaces it in
 * a future phase per implementation_plan.md Render layer.
 *
 * @param scene - Scene the light belongs to.
 * @returns The created HemisphericLight.
 */
export function createPlaceholderLight(scene: Scene): HemisphericLight {
  Logger.trace('SceneFactory.createPlaceholderLight');
  const light = new HemisphericLight(
    PREVIEW_CONSTANTS.lightName,
    new Vector3(0, 1, 0),
    scene,
  );
  light.intensity = PREVIEW_CONSTANTS.lightIntensity;
  Logger.debug('SceneFactory: placeholder light created', {
    name: light.name,
    intensity: light.intensity,
  });
  return light;
}