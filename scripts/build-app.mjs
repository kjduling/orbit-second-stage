import { build } from 'esbuild';
import { appBuildTargets } from './electron-build.mjs';

// One-shot build of the Electron main and preload bundles into dist-electron/.
// Used by the `build:app` npm script; app-dev.mjs reuses the same options in
// watch mode instead. This file declares no functions of its own.
//
// The two bundles are independent, so kick them off together instead of
// awaiting one build before starting the next.
await Promise.all(appBuildTargets().map((options) => build(options)));
