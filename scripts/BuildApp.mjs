/**
 * One-shot build of the Electron main and preload bundles into
 * `dist-electron/` (`.cjs` outputs). Used by the `build:app` npm script;
 * `AppDev.mjs` reuses the same options from `ElectronBuild.mjs` in watch mode
 * instead. This file declares no functions of its own.
 *
 * @see implementation_plan.md Phase 2 — Electron binary (v1.x)
 */
import { build } from 'esbuild';
import { appBuildTargets } from './ElectronBuild.mjs';

// The two bundles are independent, so kick them off together instead of
// awaiting one build before starting the next.
await Promise.all(appBuildTargets().map((options) => build(options)));
