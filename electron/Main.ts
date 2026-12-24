/**
 * Electron main process: the desktop shell that hosts the Vite-built renderer.
 *
 * Creates the application window, points it at the Vite dev server during
 * development or at `dist/index.html` on disk when packaged, and routes
 * window-opening requests to the real browser. All logging goes through the
 * shared {@link Logger}; raw `console.*` calls are forbidden (coding
 * standards §8 Methods log).
 *
 * @see implementation_plan.md Phase 2 — Electron binary (v1.x)
 */
import { app, BrowserWindow, shell } from 'electron';
import { join } from 'node:path';
import { Logger, LogLevel } from '../src/util/Logger.js';

// Set by scripts/AppDev.mjs when the renderer is served by the Vite dev
// server. Empty in a packaged app, where the renderer is loaded from disk.
const devServerUrl = process.env.VITE_DEV_SERVER_URL;

// Set by the `app:*Dbg` scripts. Unlike the renderer's baked-in VITE_DEBUG,
// this is a runtime signal the main process reads to open devtools.
const isDebug = process.env.ELECTRON_DEBUG === '1';

const rendererDir = join(__dirname, '..', 'dist');

/**
 * Puts the shared Logger into the main process's mode.
 *
 * Main-process output lands in the terminal that launched Electron
 * (`app:dev` and `electron .` both inherit stdio) — NOT the renderer's
 * DevTools console. Verbose logging is on for unpackaged runs and can be
 * forced on in a packaged build with ELECTRON_DEBUG=1; a packaged app is a
 * production host, so the development-only levels are suppressed there.
 *
 * @returns {void}
 */
function configureLogging(): void {
  const production = app.isPackaged;
  const verbose = isDebug || !app.isPackaged;
  Logger.setProduction(production);
  Logger.setLogLevel(verbose ? LogLevel.DEBUG : LogLevel.ERROR);
  Logger.debug('main-process logging configured', { production, verbose, isDebug });
}

configureLogging();

/**
 * Creates the application window and points it at the renderer.
 *
 * During development the renderer is served by Vite over HTTP, so edits
 * hot-reload in place. In a packaged app it is loaded from disk via `file://`.
 * Both paths serve the same `dist/` build, which is why `vite.config.ts` uses
 * a relative `base` — an absolute one would resolve against the filesystem
 * root.
 *
 * Navigation and external-open calls return promises, but they are side
 * effects rather than results anything waits on, so each is explicitly
 * discarded with `void`.
 *
 * @returns The newly created window.
 */
function createWindow(): BrowserWindow {
  Logger.trace('createWindow', { devServerUrl: devServerUrl || null });

  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    kiosk: false,
    autoHideMenuBar: false,
    fullscreenable: true,
    // Fullscreen by default, matching ../orbit-second-stage's shipped
    // behavior — this is a space combat sim and the void is the point.
    fullscreen: true,
    title: 'ORBIT — Second Stage',
    backgroundColor: '#000000',
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      // Keep the renderer isolated from Node; the preload is the only bridge.
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Branch state, per §8: "did we reach this code, and was the flag on or
  // off?" must be answerable from the logs alone.
  if (devServerUrl) {
    Logger.debug(`loading renderer from Vite dev server: ${devServerUrl}`);
    void win.loadURL(devServerUrl);
  } else {
    const entry = join(rendererDir, 'index.html');
    Logger.debug(`loading renderer from disk: ${entry}`);
    void win.loadFile(entry);
  }

  if (isDebug) {
    Logger.debug('ELECTRON_DEBUG=1: opening detached devtools');
    // Detached so the tooling does not cover the game it is inspecting.
    win.webContents.openDevTools({ mode: 'detach' });
  }

  // Anything that wants a new window goes to the real browser instead.
  win.webContents.setWindowOpenHandler(({ url }) => {
    Logger.debug(`denied in-app window open, handing URL to system browser: ${url}`);
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  Logger.info('main window created', { width: 1280, height: 800 });
  return win;
}

app
  .whenReady()
  .then(() => {
    createWindow();

    // macOS keeps the app alive with no windows open.
    app.on('activate', () => {
      Logger.debug('macOS activate: no windows open, recreating');
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  })
  .catch((error) => {
    // Ready never resolved, so no window exists to carry the failure. Log it
    // rather than letting the process die on an unhandled rejection.
    Logger.error('Failed to start the ORBIT second stage main process:', error);
  });

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    Logger.debug(`last window closed on ${process.platform}: quitting`);
    app.quit();
  } else {
    Logger.debug('last window closed on darwin: app stays alive (macOS convention)');
  }
});
