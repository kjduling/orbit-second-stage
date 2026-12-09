import { defineConfig } from 'vite';
import mkcert from 'vite-plugin-mkcert';

// Set by scripts/app-dev.mjs. Electron loads the dev server over plain HTTP:
// the mkcert root CA is not reliably trusted inside its bundled Chromium.
const isElectronDev = process.env.ELECTRON_DEV === '1';

// https://vitejs.dev/config/
export default defineConfig({
  // Relative so one bundle works for the GitHub Pages deploy *and* for Electron,
  // which reads dist/index.html straight off disk via file://.
  base: './',
  // Vite 8 types server.https as an options object (no boolean toggle), and
  // vite-plugin-mkcert only stands down on `https: false`. So gate the plugin
  // itself instead: Electron dev gets no mkcert and plain HTTP, because its
  // bundled Chromium does not reliably trust the mkcert root CA.
  plugins: isElectronDev ? [] : [mkcert()],
  resolve: {
    // Keep workspace packages (@orbit-second-stage/engine, ...) at their
    // node_modules symlink path. Following the symlink serves their sources
    // from /@fs/D:/..., so their Babylon imports resolve to /@fs/.../node_modules
    // while the app resolves the same files to /node_modules. The browser then
    // evaluates two copies of Babylon's module-scoped state (AbstractEngine,
    // EngineStore, ...), and side-effect registrars patch the wrong copy. On
    // Windows that surfaces as "LoadingScreen needs to be imported before...".
    preserveSymlinks: true,
  },
  build: {
    // Babylon's editor chunks (inspector, node/timeline editors) are megabytes
    // on their own and are already code-split behind dynamic imports, so a
    // smaller limit just reports expected sizes as mistakes.
    chunkSizeWarningLimit: 1000,
    // `rolldownOptions` is Vite 8's name for the bundler options; the older
    // `rollupOptions` key still aliases it.
    rolldownOptions: {
      onwarn(warning, warn) {
        // @babylonjs/inspector and its @fluentui dependency ship hundreds of
        // module-level "use client" directives that are meaningless once
        // bundled (a stock build prints several hundred of these). Drop only
        // that noise; surface every other warning.
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE') {
          return;
        }
        warn(warning);
      },
    },
  },
});
