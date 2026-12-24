/**
 * Electron preload: the renderer's only bridge to the main process.
 *
 * Runs before the page in an isolated world and exposes a minimal, typed
 * `window.electronInfo` through the context bridge. Nothing else crosses the
 * boundary — no `ipcRenderer`, no Node — because the renderer runs the same
 * BabylonJS scene as a plain web page. This file declares no exported methods
 * (coding standards §8 "methods log" has nothing to gate here); the typed
 * {@link ElectronInfo} contract lives in its own file per §1.
 *
 * @see implementation_plan.md Phase 2 — Electron binary (v1.x)
 */
import { contextBridge } from 'electron';
import type { ElectronInfo } from './ElectronInfo.js';

declare global {
  interface Window {
    electronInfo: ElectronInfo;
  }
}

// Runs before the renderer, in an isolated world. Expose only what the renderer
// actually needs — never `ipcRenderer` or anything else that widens the attack
// surface, since the renderer runs the same BabylonJS scene as a plain web page.
contextBridge.exposeInMainWorld('electronInfo', {
  platform: process.platform,
  electronVersion: process.versions.electron,
} satisfies ElectronInfo);
