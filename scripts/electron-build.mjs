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
 * those. Shared by `build-app.mjs` (one-shot) and `app-dev.mjs` (watch).
 *
 * @returns One options object per bundle, each already resolved to absolute
 *   paths and pointing at a `.cjs` output inside `dist-electron/`.
 */
export function appBuildTargets() {
  return [
    { name: 'main', entryPoint: 'electron/main.ts' },
    { name: 'preload', entryPoint: 'electron/preload.ts' },
  ].map(({ name, entryPoint }) => ({
    entryPoints: [join(root, entryPoint)],
    // ".cjs" keeps these CommonJS even though package.json says type: module,
    // which avoids all of Electron's ESM-in-main caveats.
    outfile: join(root, 'dist-electron', `${name}.cjs`),
    bundle: true,
    // `electron` is injected by the runtime, never bundled. `steamworks.js`
    // is a napi native module: bundling it would break `.node` resolution,
    // and its dist/ folder carries the Steam redistributables too.
    external: ['electron', 'steamworks.js'],
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    sourcemap: true,
    logLevel: 'info',
  }));
}
