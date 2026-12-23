/**
 * The WebGPU engine candidate (implementation_plan.md, Files → Render layer
 * engine bootstrap; ported from ../orbit-second-stage
 * packages/engine/src/engines/WebGpuEngineCandidate.ts).
 *
 * The preferred engine strategy: used whenever the device exposes a WebGPU
 * adapter. Support is an asynchronous probe, which is why
 * {@link EngineCandidate.isSupported} may return a promise.
 *
 * @see src/engine/EngineFactory.ts — sequences this candidate first
 */
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import { WebGPUEngine } from '@babylonjs/core/Engines/webgpuEngine';
import { Logger } from '../util/Logger.js';
import type { EngineCandidate } from './EngineCandidate.js';
import { WEBGPU_ENGINE_OPTIONS } from './EngineOptions.js';

/**
 * The WebGPU engine strategy: preferred, but only where the device exposes a
 * WebGPU adapter.
 */
export class WebGpuEngineCandidate implements EngineCandidate {
  /** @inheritdoc */
  public readonly name = 'WebGPU';

  /**
   * WebGPU support is an asynchronous adapter probe, so this cannot be a
   * synchronous check.
   *
   * @returns True when a WebGPU adapter is available.
   */
  public async isSupported(): Promise<boolean> {
    const supported = await WebGPUEngine.IsSupportedAsync;
    Logger.trace('WebGpuEngineCandidate.isSupported', { supported });
    return supported;
  }

  /**
   * Builds the WebGPU engine.
   *
   * `CreateAsync` constructs the engine and awaits `initAsync`, so a rejected
   * adapter request surfaces here as a rejected promise and lets the factory
   * fall back to the next candidate.
   *
   * @param canvas - Canvas the engine renders into.
   * @returns The initialised WebGPU engine.
   */
  public create(canvas: HTMLCanvasElement): Promise<AbstractEngine> {
    Logger.trace('WebGpuEngineCandidate.create', { canvasId: canvas?.id });
    return WebGPUEngine.CreateAsync(canvas, WEBGPU_ENGINE_OPTIONS);
  }
}