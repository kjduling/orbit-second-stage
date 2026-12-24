/**
 * Tests for the scene scaffolding helpers (implementation_plan.md, Render
 * layer → SceneFactory): the preview FreeCamera rig (keys, speed, pointer-lock
 * wiring) and the placeholder hemispheric light.
 *
 * NullEngine has no rendering canvas, so the camera-config path is verified
 * directly and the control-attach path is exercised with a stubbed canvas.
 */
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import {
  createPlaceholderLight,
  createPreviewCamera,
  PREVIEW_CONSTANTS,
} from '../../src/render/SceneFactory.js';

describe('SceneFactory', () => {
  let engine: NullEngine;
  let scene: Scene;

  beforeAll(() => {
    engine = new NullEngine();
    scene = new Scene(engine);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createPreviewCamera', () => {
    it('creates a configured FreeCamera at the preview start position', () => {
      const camera = createPreviewCamera(scene);

      expect(camera).toBeInstanceOf(FreeCamera);
      expect(camera.name).toBe(PREVIEW_CONSTANTS.cameraName);
      const { cameraStart } = PREVIEW_CONSTANTS;
      expect(camera.position.asArray()).toEqual([cameraStart.x, cameraStart.y, cameraStart.z]);
      expect(camera.speed).toBe(PREVIEW_CONSTANTS.cameraSpeed);
    });

    it('maps WASD and the arrow keys onto the movement keys', () => {
      const camera = createPreviewCamera(scene);
      // Babylon 9's keyboard input matches evt.keyCode, so the arrays must
      // carry classic key codes (W=87, A=65, S=83, D=68, arrows 37-40).
      expect(camera.keysUp).toEqual([...PREVIEW_CONSTANTS.keyCodes.up]);
      expect(camera.keysDown).toEqual([...PREVIEW_CONSTANTS.keyCodes.down]);
      expect(camera.keysLeft).toEqual([...PREVIEW_CONSTANTS.keyCodes.left]);
      expect(camera.keysRight).toEqual([...PREVIEW_CONSTANTS.keyCodes.right]);
      expect(camera.keysUp).toContain(87); // W
      expect(camera.keysUp).toContain(38); // ArrowUp
    });

    it('attaches controls and requests pointer lock on canvas click (DOM path)', () => {
      // Stub a rendering canvas so the DOM branch runs under NullEngine.
      const addEventListener = vi.fn();
      const requestPointerLock = vi.fn();
      const canvas = { addEventListener, requestPointerLock };
      vi.spyOn(engine, 'getRenderingCanvas').mockReturnValue(
        canvas as unknown as HTMLCanvasElement,
      );
      // Keyboard/mouse inputs need real DOM event plumbing; stub the attach
      // step and verify the wiring contract around it instead.
      const attachSpy = vi
        .spyOn(FreeCamera.prototype, 'attachControl')
        .mockImplementation(() => undefined);

      const camera = createPreviewCamera(scene);

      expect(attachSpy).toHaveBeenCalledWith(true);
      expect(addEventListener).toHaveBeenCalledWith('click', expect.any(Function));

      // Fire the captured click handler: it must request pointer lock so
      // Babylon's mouse input switches to movementX/Y look.
      const clickHandler = addEventListener.mock.calls[0][1] as () => void;
      clickHandler();
      expect(requestPointerLock).toHaveBeenCalled();
      expect(camera.name).toBe(PREVIEW_CONSTANTS.cameraName);
    });

    it('skips control attachment when there is no canvas (NullEngine path)', () => {
      const attachSpy = vi
        .spyOn(FreeCamera.prototype, 'attachControl')
        .mockImplementation(() => undefined);

      createPreviewCamera(scene);

      expect(engine.getRenderingCanvas()).toBeUndefined();
      expect(attachSpy).not.toHaveBeenCalled();
    });
  });

  describe('createPlaceholderLight', () => {
    it('creates a hemispheric light with the placeholder intensity', () => {
      const light = createPlaceholderLight(scene);

      expect(light).toBeInstanceOf(HemisphericLight);
      expect(light.name).toBe(PREVIEW_CONSTANTS.lightName);
      expect(light.intensity).toBe(PREVIEW_CONSTANTS.lightIntensity);
      // Points up (+Y) so any future lit meshes get a sane ambient.
      expect(light.direction.asArray()).toEqual([0, 1, 0]);
    });
  });
});
