import { contextBridge, ipcRenderer } from 'electron';
import {
  SteamIpc,
  type FindSessionsOptions,
  type HostOptions,
  type SteamBridge,
  type SteamEvent,
} from '../src/network/SteamworksIntegration';

/**
 * Shape of the `window.electronInfo` object exposed to the renderer.
 *
 * The BabylonJS scene in `src/Main.ts` needs nothing from the main process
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
    steam: SteamBridge;
  }
}

// Runs before the renderer, in an isolated world. Expose only what the renderer
// actually needs - never `ipcRenderer` or anything else that widens the attack
// surface, since the renderer runs the same BabylonJS scene as a plain web page.
contextBridge.exposeInMainWorld('electronInfo', {
  platform: process.platform,
  electronVersion: process.versions.electron,
} satisfies ElectronInfo);

/**
 * Typed IPC bridge for the Steam SDK (Phase 0.19), exposed as `window.steam`.
 *
 * Every method is a thin whitelisted wrapper around `ipcRenderer.invoke` /
 * `ipcRenderer.on`; the raw ipcRenderer object never leaves this file. The
 * channel names come from the shared contract module so main, preload, and the
 * renderer can never drift apart.
 *
 * `sendToLobby` normalizes the payload to a plain number array because
 * Uint8Array does not survive every contextBridge/structured-clone path
 * unchanged; the main-process handler rebuilds it.
 */
const steamBridge: SteamBridge = {
  getStatus: () => ipcRenderer.invoke(SteamIpc.status),
  hostSession: (options?: HostOptions) => ipcRenderer.invoke(SteamIpc.host, options),
  findSessions: (options?: FindSessionsOptions) =>
    ipcRenderer.invoke(SteamIpc.findSessions, options),
  joinSession: (lobbyId: string) => ipcRenderer.invoke(SteamIpc.join, lobbyId),
  leaveSession: () => ipcRenderer.invoke(SteamIpc.leave),
  sendToLobby: (data: Uint8Array) => ipcRenderer.invoke(SteamIpc.send, Array.from(data)),
  getAuthTicket: () => ipcRenderer.invoke(SteamIpc.authTicket),
  onEvent: (callback: (event: SteamEvent) => void) => {
    const listener = (_ipcEvent: unknown, event: SteamEvent): void => {
      callback(event);
    };
    ipcRenderer.on(SteamIpc.events, listener);
    return () => {
      ipcRenderer.removeListener(SteamIpc.events, listener);
    };
  },
};

contextBridge.exposeInMainWorld('steam', steamBridge);
