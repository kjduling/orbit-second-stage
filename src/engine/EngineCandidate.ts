/**
 * Engine-selection strategy contract (implementation_plan.md, Files → Render
 * layer engine bootstrap; ported from ../orbit-second-stage
 * packages/engine/src/engines/EngineCandidate.ts).
 *
 * The strategy layer deliberately does not import Babylon's WebGL or WebGPU
 * engine classes itself. A static import of either engine module would pull
 * that engine's implementation into every consumer of the sequencing code,
 * so the app (src/Main.ts) supplies one candidate per engine it is willing to
 * use, ordered by preference. The choice of engines therefore stays with the
 * composition root while the sequencing lives in `EngineFactory`.
 *
 * @see src/engine/EngineFactory.ts — the consumer that sequences candidates
 * @see src/engine/WebGpuEngineCandidate.ts — the preferred candidate
 * @see src/engine/WebGlEngineCandidate.ts — the fallback candidate
 */
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';

/**
 * A strategy for producing one kind of rendering engine.
 */
export interface EngineCandidate {
  /**
   * Human-readable name used when logging which engine was created, e.g.
   * "WebGPU" or "WebGL". It must describe the engine this candidate actually
   * builds: a candidate that constructs the WebGL engine must not claim to be
   * WebGPU.
   */
  readonly name: string;

  /**
   * Whether this engine can run on the current device.
   *
   * @returns True when the engine is usable here. A promise is allowed
   * because WebGPU support requires an asynchronous adapter probe.
   */
  isSupported(): boolean | Promise<boolean>;

  /**
   * Builds the engine.
   *
   * @param canvas - Canvas the engine renders into.
   * @returns The created engine, or a promise of it when construction is
   * asynchronous (WebGPU adapter initialisation).
   */
  create(canvas: HTMLCanvasElement): AbstractEngine | Promise<AbstractEngine>;
}
