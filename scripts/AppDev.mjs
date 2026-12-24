/**
 * Electron development runner: serves the renderer through Vite with HMR,
 * bundles the main and preload processes with esbuild in watch mode, and
 * relaunches Electron (debounced) whenever either bundle rebuilds cleanly.
 * Ctrl+C / SIGTERM takes the Vite server and Electron down together.
 *
 * Logging note (coding standards §8): the single status line below uses
 * `console.log` because `src/util/Logger.ts` is TypeScript containing enums,
 * which plain Node cannot import — type-stripping does not transform enums
 * ("TypeScript enum is not supported in strip-only mode"), and build tooling
 * must run without a compile step. The §8 "Logger is the only path" rule
 * governs application code (`src/`, `electron/`); this script is the tooling
 * that builds them, and the future `no-console` lint gate should exclude
 * `scripts/` for the same reason.
 *
 * @see implementation_plan.md Phase 2 — Electron binary (v1.x)
 */
import { spawn } from 'node:child_process';
import { context } from 'esbuild';
import electronBinary from 'electron';
import { createServer } from 'vite';
import { appBuildTargets, root } from './ElectronBuild.mjs';

// Tells vite.config.ts to serve over plain HTTP: the mkcert root CA is not
// reliably trusted inside Electron's bundled Chromium.
process.env.ELECTRON_DEV = '1';

let electron = null;

// 1. Renderer: let Vite serve it and hand HMR to us for free.
const vite = await createServer({ root });
await vite.listen();
const devServerUrl = vite.resolvedUrls?.local?.[0];
if (!devServerUrl) {
  throw new Error('Could not resolve the Vite dev server URL.');
}
// Build-tooling status line; see the §8 logging note in the file header.
console.log(`  renderer   ${devServerUrl}`);

/**
 * Spawns Electron against the project root and tracks the child process.
 *
 * @returns The spawned child process, also stored in the module-level `electron`
 *   handle so shutdown and relaunch can reach it.
 */
function launchElectron() {
  const child = spawn(electronBinary, ['.'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, VITE_DEV_SERVER_URL: devServerUrl },
  });
  // The previous child's "close" can land after the next one is assigned, so
  // only the child we are tracking is allowed to clear the handle.
  child.on('close', () => {
    if (electron === child) {
      electron = null;
    }
  });
  electron = child;
}

/** Handle for the pending debounced relaunch, if any. */
let relaunchTimer;

/**
 * Queues a relaunch, coalescing bursts of rebuilds into a single restart.
 *
 * `main.cjs` and `preload.cjs` rebuild independently, so without the debounce a
 * single edit would tear down and restart Electron twice.
 *
 * @returns {void}
 */
function scheduleRelaunch() {
  clearTimeout(relaunchTimer);
  relaunchTimer = setTimeout(() => {
    electron?.kill();
    launchElectron();
  }, 100);
}

// 2. Electron: bundle the main/preload processes, watch them, and relaunch on change.
//
// The two bundles are independent, so their watch contexts are created
// concurrently; the debounced relaunch still coalesces a rebuild of both into a
// single Electron restart.
await Promise.all(
  appBuildTargets().map(async (options) => {
    const buildContext = await context({
      ...options,
      plugins: [
        {
          name: 'relaunch-electron',
          /**
           * Registers the rebuild-completion hook.
           *
           * @param {import("esbuild").PluginBuild} build - esbuild's build
           *   context for this bundle.
           * @returns {void}
           */
          setup(build) {
            // Keep the last good bundle on screen if a rebuild fails.
            build.onEnd((result) => {
              if (result.errors.length === 0) {
                scheduleRelaunch();
              }
            });
          },
        },
      ],
    });
    await buildContext.watch();
  }),
);

/**
 * Stops the relaunch timer and terminates Electron.
 *
 * Deliberately does not close the Vite server: the signal handlers below do
 * that, so it can be awaited before the process exits.
 *
 * @returns {void}
 */
function shutdown() {
  clearTimeout(relaunchTimer);
  electron?.kill();
}

// Electron outlives Ctrl+C unless we take it down with us.
process.on('exit', () => electron?.kill());
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    shutdown();
    await vite.close();
    process.exit(0);
  });
}
