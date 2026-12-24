/**
 * The shape of the `window.electronInfo` object exposed to the renderer by
 * the preload bridge (`electron/Preload.ts`).
 *
 * The BabylonJS scene in `src/Main.ts` needs nothing from the main process
 * today; this exists to show the safe way to reach it later and to give the
 * renderer a typed global. It lives in its own file per coding standards §1
 * (one file per interface); `Preload.ts` imports it with `import type`, so
 * esbuild emits no runtime dependency and no CommonJS interop helpers into
 * the preload bundle.
 *
 * @see implementation_plan.md Phase 2 — Electron binary (v1.x)
 */
export interface ElectronInfo {
  /** Operating system the app is running on, e.g. `"darwin"`. */
  readonly platform: NodeJS.Platform;
  /** Version of the Electron runtime hosting the renderer. */
  readonly electronVersion: string;
}
