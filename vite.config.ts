/**
 * Vite configuration for the ORBIT rewrite.
 *
 * The app is a single-page vanilla TypeScript bundle; assets (GLB models,
 * textures, missions) live in `public/` and are served verbatim. The same
 * bundle feeds the web deploy and the Electron shell (`electron/`), which
 * loads dist/index.html straight off disk. Test configuration lives in
 * vitest.config.ts, which Vitest prefers over this file so browser-only
 * plugins never load during tests.
 */
import { defineConfig } from 'vite';
import mkcert from 'vite-plugin-mkcert';

// Set by scripts/app-dev.mjs. Electron loads the dev server over plain HTTP:
// the mkcert root CA is not reliably trusted inside its bundled Chromium.
const isElectronDev = process.env.ELECTRON_DEV === '1';

export default defineConfig({
  // Relative so one bundle works for the web deploy *and* for Electron, which
  // reads dist/index.html straight off disk via file:// — an absolute base
  // would resolve against the filesystem root there.
  base: './',
  // Locally-trusted HTTPS for the browser dev server: WebXR (`immersive-vr`)
  // and the Gamepad/pointer-lock APIs only work in secure contexts, so dev
  // must run on https too — not just the deployed build. Electron dev gets
  // plain HTTP instead (see above), so the plugin stands down there.
  plugins: isElectronDev ? [] : [mkcert()],
  build: {
    target: 'es2022',
    sourcemap: true,
    // Babylon's core is hundreds of kilobytes on its own and already
    // code-split, so the default limit just reports expected sizes as
    // mistakes. The lazily-imported @babylonjs/inspector editor chunk is
    // megabytes on its own and expected to trip this too.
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
