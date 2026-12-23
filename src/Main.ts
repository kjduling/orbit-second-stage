/**
 * Application entry point (implementation plan §Implementation Order, step 1,
 * extended with the starfield scaffolding).
 *
 * Boots the BabylonJS engine on the page's canvas, builds the preview camera
 * + placeholder light via SceneFactory, and hangs the Tycho-2 starfield off
 * the scene (implementation_plan.md, Render layer). The starfield's sky shell
 * is re-centered on the camera every frame via updateCamera() before render.
 * All logging goes through {@link Logger}; raw `console.*` calls are
 * forbidden (coding standards, Logging rule).
 */
import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Logger, LogLevel } from './util/Logger.js';
import { createPlaceholderLight, createPreviewCamera } from './render/SceneFactory.js';
import { createStarfield } from './render/Starfield.js';
import type { IStarfield } from './render/IStarfield.js';

/**
 * Retrieves the render canvas element from the document.
 *
 * @returns The canvas element declared in `index.html`.
 * @throws If the canvas is missing — the app cannot run without it.
 */
function getCanvas(): HTMLCanvasElement {
  const canvas = document.getElementById('renderCanvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('Render canvas #renderCanvas not found in document');
  }
  return canvas;
}

/**
 * Creates and starts the BabylonJS engine, scene, preview camera, placeholder
 * light, and starfield.
 */
function start(): void {
  Logger.setProduction(import.meta.env.PROD);
  // Development gets DEBUG chatter (starfield build stats, control attach);
  // production stays at ERROR+WARN only (Logger rule 8, level discipline).
  Logger.setLogLevel(import.meta.env.DEV ? LogLevel.DEBUG : LogLevel.ERROR);
  Logger.info('ORBIT second stage booting');

  const canvas = getCanvas();
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 1);

  // Scene scaffolding (implementation_plan.md, Render layer): preview camera
  // + placeholder light first, then the starfield content.
  const camera = createPreviewCamera(scene);
  createPlaceholderLight(scene);
  const starfield: IStarfield = createStarfield(scene);
  // Prime the shell/culling against the real camera before the first frame so
  // the placeholder geometry is never rendered.
  starfield.updateCamera(camera);

  engine.runRenderLoop(() => {
    // Skybox follow + behind-camera culling must run before every render.
    starfield.updateCamera(camera);
    scene.render();
  });

  window.addEventListener('resize', () => {
    engine.resize();
  });

  const overlay = document.getElementById('loading-overlay');
  if (overlay !== null) {
    overlay.classList.add('hidden');
  }

  Logger.info('Engine started');
}

start();