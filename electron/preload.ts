import { contextBridge } from "electron";

/**
 * Shape of the `window.electronInfo` object exposed to the renderer.
 *
 * The BabylonJS scene in `src/main.ts` needs nothing from the main process
 * today. This exists to show the safe way to reach it later: declaring the shape
 * here gives the renderer a typed global. Deliberately not exported, which keeps
 * esbuild from emitting empty CommonJS interop helpers into the preload.
 */
interface ElectronInfo {
    /** Operating system the app is running on, e.g. `"darwin"`. */
    readonly platform: NodeJS.Platform;
    /** Version of the Electron runtime hosting the renderer. */
    readonly electronVersion: string;
}

declare global {
    interface Window {
        electronInfo: ElectronInfo;
    }
}

// Runs before the renderer, in an isolated world. Expose only what the renderer
// actually needs - never `ipcRenderer` or anything else that widens the attack
// surface, since the renderer runs the same BabylonJS scene as a plain web page.
contextBridge.exposeInMainWorld("electronInfo", {
    platform: process.platform,
    electronVersion: process.versions.electron,
} satisfies ElectronInfo);