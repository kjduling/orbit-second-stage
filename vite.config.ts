/**
 * Vite configuration for the ORBIT rewrite.
 *
 * The app is a single-page vanilla TypeScript bundle; assets (GLB models,
 * textures, missions) live in `public/` and are served verbatim. Test
 * configuration lives in `vitest.config.ts`, which Vitest prefers over this
 * file so browser-only plugins never load during tests.
 */
import { defineConfig } from 'vite';
import mkcert from 'vite-plugin-mkcert';

export default defineConfig({
  // Locally-trusted HTTPS for the dev server: WebXR (`immersive-vr`) and the
  // Gamepad/pointer-lock APIs only work in secure contexts, so dev must run
  // on https too — not just the deployed build.
  plugins: [mkcert()],
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});