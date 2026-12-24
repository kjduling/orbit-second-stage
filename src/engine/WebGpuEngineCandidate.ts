/**
 * The WebGPU engine candidate (implementation_plan.md, Files → Render layer
 * engine bootstrap; ported from ../orbit-second-stage
 * packages/engine/src/engines/WebGpuEngineCandidate.ts).
 *
 * The preferred engine strategy: used whenever the device exposes a WebGPU
 * adapter. Support is probed with a cheap `navigator.gpu` presence check so
 * the capability question never loads engine code; the heavy
 * `@babylonjs/core/Engines/webgpuEngine` module is imported lazily inside
 * {@link WebGpuEngineCandidate.create}, which keeps the whole WebGPU
 * implementation (including its WGSL shader registrations) out of the main
 * bundle. Vite emits it as a separate chunk that is fetched on demand: over
 * HTTP for the web deploy, and from local disk inside the Electron asar for
 * the desktop build — never from a remote host. A device that passes the
 * presence check but has no usable adapter fails inside `CreateAsync`, whose
 * rejection `EngineFactory` turns into the WebGL fallback.
 *
 * @see src/engine/EngineFactory.ts — sequences this candidate first
 */
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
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
   * Cheap synchronous capability probe: the WebGPU API is present on the
   * browser when `navigator.gpu` exists. Babylon's own `IsSupportedAsync`
   * additionally requests an adapter; that stricter check happens implicitly
   * in {@link WebGpuEngineCandidate.create}, whose rejection the factory
   * treats as "unsupported, try the next candidate". Keeping this check
   * synchronous means the probe never triggers the engine chunk download.
   *
   * @returns True when the WebGPU API is exposed to this page.
   */
  public isSupported(): boolean {
    // globalThis: safe under plain Node (tests), where the Navigator global
    // exists but has no `gpu`. lib.dom does not type `gpu` (it lives in
    // @webgpu/types), hence the narrow cast.
    const nav = globalThis.navigator as unknown as { gpu?: unknown } | undefined;
    const supported = nav?.gpu !== undefined;
    Logger.trace('WebGpuEngineCandidate.isSupported', { supported });
    return supported;
  }

  /**
   * Builds the WebGPU engine, lazily importing the engine module so its
   * implementation stays a separate on-demand chunk.
   *
   * `CreateAsync` constructs the engine and awaits `initAsync`, so a rejected
   * adapter request (including a failing dynamic import) surfaces here as a
   * rejected promise and lets the factory fall back to the next candidate.
   *
   * @param canvas - Canvas the engine renders into.
   * @returns The initialised WebGPU engine.
   */
  public async create(canvas: HTMLCanvasElement): Promise<AbstractEngine> {
    Logger.trace('WebGpuEngineCandidate.create', { canvasId: canvas?.id });
    const { WebGPUEngine } = await import('@babylonjs/core/Engines/webgpuEngine');
    return WebGPUEngine.CreateAsync(canvas, WEBGPU_ENGINE_OPTIONS);
  }
}
