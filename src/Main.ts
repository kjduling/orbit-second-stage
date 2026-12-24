/**
 * Application entry point (implementation_plan.md, Render layer → Starfield
 * + SceneFactory "sun light at Sol"; implementation order §step 1, extended
 * with the starfield scaffolding and the sun).
 *
 * Boots the rendering engine on the page's canvas — WebGPU preferred, with a
 * WebGL2 fallback when WebGPU is unsupported or fails to initialise
 * (src/engine/EngineFactory) — then builds the preview camera + placeholder
 * light via SceneFactory, hangs the Tycho-2 starfield off the scene, and
 * places the sun (textured glowing sphere + PointLight + GlowLayer) at Sol.
 * When neither engine can start, an informative on-page error replaces the
 * blank canvas. Per frame: the starfield's sky shell is re-centered on the
 * camera via updateCamera(), and the sun advances its slow spin via
 * update(dt) — both before render. In debug mode (dev server, a VITE_DEBUG
 * build, or a ?dev/?debug URL — src/DebugMode) Shift+Ctrl+Alt+I toggles the
 * Babylon inspector. All logging goes through {@link Logger}; raw `console.*`
 * calls are forbidden (coding standards, Logging rule).
 */
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import { Scene } from '@babylonjs/core/scene';
import { Color4 } from '@babylonjs/core/Maths/math.color';
// Side-effect import: in @babylonjs/core 9, Scene.prototype.debugLayer is only
// installed when this module is loaded (it calls RegisterDebugLayer()). The
// narrow subpath imports used elsewhere never touch @babylonjs/core/Debug, so
// without this import scene.debugLayer stayed undefined and the inspector
// shortcut threw "Cannot read properties of undefined (reading 'isVisible')"
// before it could dynamically import @babylonjs/inspector. Importing the
// inspector alone is not enough: the handler reads debugLayer before the
// dynamic import resolves (../SAVE-orbit-second-stage-SAVE trap).
import '@babylonjs/core/Debug/debugLayer';
import { Logger, LogLevel } from './util/Logger.js';
import { isDebugEnabled } from './DebugMode.js';
import { EngineFactory } from './engine/EngineFactory.js';
import { WebGpuEngineCandidate } from './engine/WebGpuEngineCandidate.js';
import { WebGlEngineCandidate } from './engine/WebGlEngineCandidate.js';
import { createPlaceholderLight, createPreviewCamera } from './render/SceneFactory.js';
import { createStarfield } from './render/Starfield.js';
import { createSun } from './render/Sun.js';
import type { IStarfield } from './render/IStarfield.js';
import type { ISun } from './render/ISun.js';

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
 * Last-resort path when no engine candidate could start (neither a WebGPU
 * adapter nor a WebGL2 context exists on this device): hides the loading
 * overlay — otherwise it would sit frozen over a blank canvas — and replaces
 * the page with an informative message explaining what is missing and what
 * to try. The error detail is appended so a developer can still see the
 * underlying factory failure without opening the console.
 *
 * @param error - The failure that exhausted the engine candidates.
 */
function showFatalError(error: unknown): void {
  Logger.error('No rendering engine could start on this device', error);

  const overlay = document.getElementById('loading-overlay');
  if (overlay !== null) {
    overlay.classList.add('hidden');
  }

  const panel = document.createElement('div');
  panel.id = 'fatal-error';

  const heading = document.createElement('h1');
  heading.textContent = 'ORBIT cannot start';

  const message = document.createElement('p');
  message.textContent =
    'This browser or device supports neither WebGPU nor WebGL 2, so the 3D ' +
    'renderer cannot start. Try an up-to-date Chrome, Edge, Firefox, or Safari ' +
    'with hardware acceleration enabled.';

  const detail = document.createElement('p');
  detail.className = 'fatal-error-detail';
  detail.textContent = `Details: ${error instanceof Error ? error.message : String(error)}`;

  panel.append(heading, message, detail);
  document.body.appendChild(panel);
}

/**
 * Creates and starts the rendering engine (WebGPU preferred, WebGL2
 * fallback), scene, preview camera, placeholder light, starfield, and sun.
 */
async function start(): Promise<void> {
  Logger.setProduction(import.meta.env.PROD);
  // Development gets DEBUG chatter (starfield build stats, control attach);
  // production stays at ERROR+WARN only (Logger rule 8, level discipline).
  Logger.setLogLevel(import.meta.env.DEV ? LogLevel.DEBUG : LogLevel.ERROR);
  Logger.info('ORBIT second stage booting');

  const canvas = getCanvas();

  // Engine selection: prefer WebGPU, fall back to WebGL2 when WebGPU is
  // unsupported or fails to initialise. Exhausting every candidate (no
  // WebGPU adapter AND no WebGL2 context) throws inside the factory; that
  // failure becomes the on-page error message rather than a stuck overlay.
  const engineFactory = new EngineFactory([
    new WebGpuEngineCandidate(),
    new WebGlEngineCandidate(),
  ]);
  let engine: AbstractEngine;
  try {
    engine = await engineFactory.create(canvas);
  } catch (error) {
    showFatalError(error);
    return;
  }

  const scene = new Scene(engine);
  scene.clearColor = new Color4(0, 0, 0, 1);

  // Scene scaffolding (implementation_plan.md, Render layer): preview camera
  // + placeholder light first, then the starfield and sun content.
  const camera = createPreviewCamera(scene);
  createPlaceholderLight(scene);
  const starfield: IStarfield = createStarfield(scene);
  // Prime the shell/culling against the real camera before the first frame so
  // the placeholder geometry is never rendered.
  starfield.updateCamera(camera);
  const sun: ISun = createSun(scene);

  engine.runRenderLoop(() => {
    // Skybox follow + behind-camera culling must run before every render;
    // the sun's slow spin advances on real frame delta (ms → s).
    starfield.updateCamera(camera);
    sun.update(engine.getDeltaTime() / 1000);
    scene.render();
  });

  window.addEventListener('resize', () => {
    engine.resize();
  });

  // Babylon inspector toggle (Shift+Ctrl+Alt+I): a debugging tool, so it is
  // gated — always available on the dev server, in debug builds
  // (VITE_DEBUG=true: npm run buildDbg / app:startDbg), or in any build whose
  // URL carries ?dev/?debug (the temporary escape hatch for poking at a
  // release bundle without rebuilding it). A plain release build never loads
  // the inspector (src/DebugMode).
  window.addEventListener('keydown', (ev) => {
    if (!(ev.shiftKey && ev.ctrlKey && ev.altKey && ev.code === 'KeyI')) {
      return;
    }
    if (import.meta.env.PROD && !isDebugEnabled()) {
      return;
    }
    if (scene.debugLayer.isVisible()) {
      scene.debugLayer.hide();
      return;
    }
    // The inspector's export map exposes only the full "." entry, and the
    // debug layer needs the full inspector, so this is the one deliberate
    // package-root import. Being dynamic, the megabyte-scale editor chunk is
    // fetched only when the shortcut actually fires — never in the initial
    // bundle.
    import('@babylonjs/inspector')
      .then(() => scene.debugLayer.show())
      .catch((error: unknown) => {
        Logger.warn('Failed to load the Babylon inspector', error);
      });
  });

  const overlay = document.getElementById('loading-overlay');
  if (overlay !== null) {
    overlay.classList.add('hidden');
  }

  Logger.info('Engine started');
}

// Top-level rejection guard: start() only catches engine-creation failures
// itself, so route anything else to the fatal-error overlay instead of
// letting the promise float unhandled.
start().catch(showFatalError);
