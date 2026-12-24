/**
 * Shared esbuild configuration for the Electron main and preload bundles.
 *
 * Vite builds the renderer into `dist/`, but the Electron main and preload
 * scripts are plain Node bundles with no Vite involvement, so esbuild handles
 * those. This module is the single source of truth for their build options,
 * shared by `BuildApp.mjs` (one-shot) and `AppDev.mjs` (watch).
 *
 * @see implementation_plan.md Phase 2 — Electron binary (v1.x)
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Absolute path to the project root, resolved from this script's own location so
 * the build works regardless of the current working directory.
 */
export const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Builds the esbuild options for the two Node-side bundles.
 *
 * Vite builds the renderer into `dist/`, but the Electron main and preload
 * scripts are plain Node bundles with no Vite involvement, so esbuild handles
 * those. Shared by `BuildApp.mjs` (one-shot) and `AppDev.mjs` (watch).
 *
 * @returns One options object per bundle, each already resolved to absolute
 *   paths and pointing at a `.cjs` output inside `dist-electron/`.
 */
export function appBuildTargets() {
  return [
    { name: 'main', entryPoint: 'electron/Main.ts' },
    { name: 'preload', entryPoint: 'electron/Preload.ts' },
  ].map(({ name, entryPoint }) => ({
    entryPoints: [join(root, entryPoint)],
    // ".cjs" keeps these CommonJS even though package.json says type: module,
    // which avoids all of Electron's ESM-in-main caveats.
    outfile: join(root, 'dist-electron', `${name}.cjs`),
    bundle: true,
    // `electron` is injected by the runtime, never bundled.
    external: ['electron'],
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    sourcemap: true,
    logLevel: 'info',
  }));
}
