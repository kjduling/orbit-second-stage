/**
 * The WebGL engine candidate (implementation_plan.md, Files → Render layer
 * engine bootstrap; ported from ../orbit-second-stage
 * packages/engine/src/engines/WebGlEngineCandidate.ts).
 *
 * The universal fallback strategy. Babylon 9's WebGL `Engine` requires a
 * WebGL2 context; when the device cannot provide one the constructor throws
 * ("WebGL not supported"), which {@link EngineFactory} turns into the
 * candidate-exhausted failure that src/Main.ts surfaces as an on-page error.
 *
 * @see src/engine/EngineFactory.ts — sequences this candidate last
 */
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import { Engine } from '@babylonjs/core/Engines/engine';
import { Logger } from '../util/Logger.js';
import type { EngineCandidate } from './EngineCandidate.js';
import { WEBGL_ENGINE_OPTIONS } from './EngineOptions.js';

/**
 * The WebGL engine strategy: the universal fallback.
 */
export class WebGlEngineCandidate implements EngineCandidate {
  /** @inheritdoc */
  public readonly name = 'WebGL';

  /**
   * Every browser the game targets can create a WebGL context, so this is the
   * last candidate the factory tries; a device without one fails at
   * construction instead, and the factory reports the exhaustion.
   *
   * @returns Always true.
   */
  public isSupported(): boolean {
    return true;
  }

  /**
   * Builds the WebGL engine.
   *
   * @param canvas - Canvas the engine renders into.
   * @returns The WebGL engine.
   * @throws Error when the browser cannot provide a WebGL2 context.
   */
  public create(canvas: HTMLCanvasElement): AbstractEngine {
    Logger.trace('WebGlEngineCandidate.create', { canvasId: canvas?.id });
    return new Engine(canvas, true, WEBGL_ENGINE_OPTIONS, true);
  }
}