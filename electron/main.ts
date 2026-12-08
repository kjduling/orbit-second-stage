import { app, BrowserWindow, ipcMain, shell } from 'electron';
import { join } from 'node:path';
import { Logger, LogLevel } from '@orbit-second-stage/logger';
import { SteamManager, type SteamworksModule } from './steam/SteamManager';
import {
  encodeEvent,
  resolveAppId,
  SteamIpc,
  type FindSessionsOptions,
  type HostOptions,
} from '../src/network/SteamworksIntegration';

// Set by scripts/app-dev.mjs when the renderer is served by the Vite dev server.
// Empty in a packaged app, where the renderer is loaded from disk.
const devServerUrl = process.env.VITE_DEV_SERVER_URL;

// Set by the `app:*Dbg` scripts. Unlike the renderer's baked-in VITE_DEBUG, this
// is a runtime signal the main process reads to open devtools.
const isDebug = process.env.ELECTRON_DEBUG === '1';

const rendererDir = join(__dirname, '..', 'dist');

/**
 * Enables the Steam overlay as early as possible.
 *
 * steamworks.js's electronEnableSteamOverlay() appends Chromium command-line
 * switches (`in-process-gpu`, `disable-direct-composition`) that only take
 * effect before the app is ready, and hooks `browser-window-created` for its
 * frame invalidator — so this fires at module evaluation, not after Steam init.
 * The native import is dynamic and fully guarded: a missing binding must
 * degrade to "no overlay", never crash the main process.
 */
function enableSteamOverlay(): void {
  void import('steamworks.js')
    .then((steamworks) => {
      steamworks.electronEnableSteamOverlay();
    })
    .catch((error) => {
      console.warn('[steam] overlay setup skipped (best-effort):', error);
    });
}

enableSteamOverlay();

/**
 * Creates the application window and points it at the renderer.
 *
 * During development the renderer is served by Vite over HTTP, so edits
 * hot-reload in place. In a packaged app it is loaded from disk via `file://`.
 * Both paths serve the same `dist/` build, which is why `vite.config.ts` uses a
 * relative `base` - an absolute one would resolve against the filesystem root.
 *
 * Navigation and external-open calls return promises, but they are side effects
 * rather than results anything waits on, so each is explicitly discarded with
 * `void` (the no-floating-promises lint gate requires a deliberate decision).
 *
 * @returns The newly created window.
 */
function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    kiosk: false,
    autoHideMenuBar: false,
    fullscreenable: true,
    fullscreen: true,
    title: 'Orbit Second Stage',
    backgroundColor: '#000000',
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      // Keep the renderer isolated from Node; the preload is the only bridge.
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (devServerUrl) {
    void win.loadURL(devServerUrl);
  } else {
    void win.loadFile(join(rendererDir, 'index.html'));
  }

  if (isDebug) {
    // Detached so the tooling does not cover the game it is inspecting.
    win.webContents.openDevTools({ mode: 'detach' });
  }

  // Anything that wants a new window goes to the real browser instead.
  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  return win;
}

/**
 * Registers one `ipcMain.handle` per SteamIpc invoke channel and fans manager
 * events out to every window on the single push channel. The renderer reaches
 * these only through the whitelisted `window.steam` bridge in preload.ts.
 *
 * Handlers are registered even when Steam is unavailable: SteamManager's
 * methods degrade safely (empty/false/null + an `error` event), so a promise
 * from the renderer always resolves instead of rejecting with "no handler".
 *
 * @returns A disposer that stops the event fan-out.
 */
function registerSteamIpc(steam: SteamManager): () => void {
  ipcMain.handle(SteamIpc.status, () => steam.getStatus());
  ipcMain.handle(SteamIpc.host, (_event, options?: HostOptions) => steam.hostSession(options));
  ipcMain.handle(SteamIpc.findSessions, (_event, options?: FindSessionsOptions) =>
    steam.findSessions(options),
  );
  ipcMain.handle(SteamIpc.join, (_event, lobbyId: string) => steam.joinSession(lobbyId));
  ipcMain.handle(SteamIpc.leave, () => steam.leaveSession());
  // The renderer sends a plain number array: Uint8Array does not survive every
  // contextBridge/structured-clone path unchanged. Main rebuilds it here.
  ipcMain.handle(SteamIpc.send, (_event, data: number[]) =>
    steam.sendToLobby(new Uint8Array(data)),
  );
  ipcMain.handle(SteamIpc.authTicket, () => steam.getAuthTicket());

  return steam.on('*', (event) => {
    for (const window of BrowserWindow.getAllWindows()) {
      window.webContents.send(SteamIpc.events, encodeEvent(event));
    }
  });
}

/**
 * Initializes the Steam SDK and wires its IPC surface. Never throws: every
 * failure mode (missing native binding, Steam not running, invalid app id)
 * degrades to a status the renderer can read through `window.steam.getStatus()`.
 */
/**
 * Steam diagnostics live in the main process, so their Logger output lands in
 * the terminal that launched Electron (app-dev.mjs inherits stdio) — NOT the
 * renderer DevTools console. Debug level is on for unpackaged runs and can be
 * forced on in a packaged build with STEAM_DEBUG=1.
 */
function configureSteamLogging(): void {
  const verbose = process.env.STEAM_DEBUG === '1' || !app.isPackaged;
  Logger.setLogLevel(verbose ? LogLevel.DEBUG : LogLevel.ERROR);
}

async function initializeSteam(): Promise<void> {
  configureSteamLogging();
  let steamworksModule: SteamworksModule | null = null;
  try {
    // Dynamic import keeps a native-binding load failure non-fatal. esbuild
    // treats 'steamworks.js' as external (scripts/electron-build.mjs), so this
    // resolves to the package's own index.js at runtime. The cast bridges the
    // package's ambient namespace types to the mockable interface; the live
    // surface is verified by scripts/steam-smoke.mjs.
    steamworksModule = (await import('steamworks.js')) as unknown as SteamworksModule;
  } catch (error) {
    console.warn('[steam] steamworks.js could not be loaded:', error);
  }

  const steam = new SteamManager(steamworksModule);
  const status = steam.init(resolveAppId(process.env));
  if (!status.available) {
    // The overlay was already attempted at module load; log and carry on.
    console.warn('[steam] unavailable:', status.error);
  }

  const unregisterEvents = registerSteamIpc(steam);
  app.on('before-quit', () => {
    unregisterEvents();
    steam.shutdown();
  });
}

app
  .whenReady()
  .then(() => {
    createWindow();

    // macOS keeps the app alive with no windows open.
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });

    return initializeSteam();
  })
  .catch((error) => {
    // Ready never resolved, so no window exists to carry the failure. Log it
    // rather than letting the process die on an unhandled rejection.
    console.error('Failed to start the Orbit Second Stage main process:', error);
  });

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
