// The engine package's public entry point.
//
// Consumers import from "@orbit-second-stage/engine" and never from a deep path inside src/:
// the package.json "exports" map exposes only this entry. The barrel holds no
// logic, so the public API is exactly what is re-exported here.
//
// Relative imports carry explicit ".js" extensions because the package ships as
// plain Node ESM (module: "NodeNext"), which needs them on relative specifiers.
// tsc and Vite both resolve them back to the TypeScript sources.

// Object model and lifecycle contracts
export * from './GameObject.js';
export * from './components/Component.js';
export * from './interfaces/Lifecycle.js';

// Stages and the frame loop
export * from './Stage.js';
export * from './StageManager.js';
export * from './FrameScheduler.js';

// Built-in components
export * from './components/VisualComponent.js';
export * from './components/CharacterMovement.js';

// Input
export * from './input/InputAction.js';
export * from './input/InputSource.js';
export * from './input/InputSystem.js';

// Time
export * from './time/Clock.js';

// Game mode
export * from './core/game-mode.js';

// Rendering engines and asset loading.
//
// EngineFactory and BuiltInLoaderRegistrar are the injection points: they hold
// no Babylon engine or loader import themselves. The concrete WebGPU/WebGL
// candidates below do import @babylonjs/core, but the app builds Main with
// them, so consumers get everything through this one entry point.
export * from './engines/EngineCandidate.js';
export * from './engines/EngineFactory.js';
export * from './engines/WebGpuEngineCandidate.js';
export * from './engines/WebGlEngineCandidate.js';
export * from './loading/BuiltInLoaderRegistrar.js';
