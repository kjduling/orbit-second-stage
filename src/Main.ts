/**
 * Application entry point (implementation plan §Implementation Order, step 1).
 *
 * Boots the BabylonJS engine on the page's canvas with an empty scene — the
 * future starfield/solar-system layers hang off this scene. All logging goes
 * through {@link Logger}; raw `console.*` calls are forbidden (coding
 * standards, Logging rule).
 */
import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { Logger } from './util/Logger.js';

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
 * Creates and starts the BabylonJS engine and scene.
 */
function start(): void {
  Logger.setProduction(import.meta.env.PROD);
  Logger.info('ORBIT second stage booting');

  const canvas = getCanvas();
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 1);

  engine.runRenderLoop(() => {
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