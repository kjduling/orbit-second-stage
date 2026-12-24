/**
 * Shared engine construction options (implementation_plan.md, Files → Render
 * layer engine bootstrap; ported from ../orbit-second-stage
 * packages/engine/src/engines/EngineOptions.ts).
 *
 * The options that mean the same thing to both the WebGPU and the WebGL
 * engine live in one constant so the two candidates cannot drift on them.
 * Each engine's options type is derived from its own constructor signature so
 * it can never drift from the signature it is passed to.
 */
import type { Engine } from '@babylonjs/core/Engines/engine';
import type { WebGPUEngine } from '@babylonjs/core/Engines/webgpuEngine';

/**
 * The WebGL engine options type, taken from the Engine constructor itself so
 * it can never drift from the signature it is passed to.
 */
export type WebGlEngineOptions = NonNullable<ConstructorParameters<typeof Engine>[2]>;

/**
 * The WebGPU engine options type, taken from the WebGPUEngine constructor for
 * the same reason.
 */
export type WebGpuEngineOptions = NonNullable<ConstructorParameters<typeof WebGPUEngine>[1]>;

/**
 * Options that mean the same thing to both engines.
 *
 * Kept in one constant so the WebGPU and WebGL candidates cannot drift on the
 * settings that genuinely apply to both. `powerPreference` is asserted to the
 * literal "high-performance" because the WebGL and WebGPU option types source
 * it from different DOM lib types (WebGLPowerPreference / GPUPowerPreference);
 * the value is valid in both.
 */
export const SHARED_ENGINE_OPTIONS = {
  antialias: true,
  adaptToDeviceRatio: true,
  audioEngine: true,
  useHighPrecisionMatrix: true,
  premultipliedAlpha: true,
  doNotHandleContextLost: false,
  stencil: true,
  powerPreference: 'high-performance',
} as const;

/**
 * Options for the WebGL engine.
 *
 * Adds the WebGL-only context options (`preserveDrawingBuffer`, `alpha`) on
 * top of the settings shared with WebGPU.
 */
export const WEBGL_ENGINE_OPTIONS: WebGlEngineOptions = {
  ...SHARED_ENGINE_OPTIONS,
  preserveDrawingBuffer: true,
  alpha: true,
};

/**
 * Options for the WebGPU engine.
 *
 * `preserveDrawingBuffer` and `alpha` are WebGL context options with no
 * WebGPU equivalent, so they are omitted rather than passed through and
 * silently ignored.
 */
export const WEBGPU_ENGINE_OPTIONS: WebGpuEngineOptions = {
  ...SHARED_ENGINE_OPTIONS,
};
