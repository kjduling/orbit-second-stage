import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { root } from '../scripts/electron-build.mjs';
import { SteamIpc } from '../src/network/SteamworksIntegration';

/**
 * electron/main.ts reads VITE_DEV_SERVER_URL at import time and immediately
 * calls app.whenReady(), so each case needs a fresh module registry and its own
 * mock of the electron runtime.
 */
/** The subset of BrowserWindow's options these tests inspect. */
interface WindowOptions {
  width: number;
  height: number;
  webPreferences: {
    preload: string;
    contextIsolation: boolean;
    nodeIntegration: boolean;
  };
}

const mocks = vi.hoisted(() => {
  const win = {
    loadURL: vi.fn(),
    loadFile: vi.fn(),
    webContents: { setWindowOpenHandler: vi.fn(), openDevTools: vi.fn(), send: vi.fn() },
  };
  // Stand-in for the SteamManager instance main.ts gets from `new`.
  const steam = {
    init: vi.fn(),
    shutdown: vi.fn(),
    // Declared parameters so mock.calls destructures with types.
    on: vi.fn((_event: string, _handler: (event: unknown) => void) => () => {}),
    getStatus: vi.fn(),
    hostSession: vi.fn(),
    findSessions: vi.fn(),
    joinSession: vi.fn(),
    leaveSession: vi.fn(),
    sendToLobby: vi.fn(),
    getAuthTicket: vi.fn(),
  };
  return {
    win,
    // The real API is a class called with `new`, so the stand-in must be
    // constructible. Declaring the parameter type also gives mock.calls a
    // non-empty tuple to destructure.
    electronBrowser: vi.fn(function (_options: unknown) {
      return win;
    }),
    getAllWindows: vi.fn(() => [win]),
    whenReady: vi.fn(() => Promise.resolve()),
    on: vi.fn(),
    quit: vi.fn(),
    openExternal: vi.fn(),
    // Declared parameters so mock.calls destructures with types.
    ipcHandle: vi.fn((_channel: string, _handler: (...args: unknown[]) => unknown) => undefined),
    electronEnableOverlay: vi.fn(),
    steam,
    // Same `new`-returns-an-object trick as electronBrowser above.
    SteamManager: vi.fn(function (_steamworks: unknown) {
      return steam;
    }),
  };
});

vi.mock('electron', () => ({
  app: {
    whenReady: mocks.whenReady,
    on: mocks.on,
    quit: mocks.quit,
  },
  BrowserWindow: Object.assign(mocks.electronBrowser, {
    // getAllWindows is a static in the real API.
    getAllWindows: mocks.getAllWindows,
  }),
  shell: { openExternal: mocks.openExternal },
  ipcMain: { handle: mocks.ipcHandle },
}));

vi.mock('../electron/steam/SteamManager', () => ({
  SteamManager: mocks.SteamManager,
}));

/** A stand-in for the steamworks.js module (its init pumps callbacks internally). */
const steamworksModuleFactory = () => ({
  init: vi.fn(),
  electronEnableSteamOverlay: mocks.electronEnableOverlay,
});

/**
 * Imports a fresh copy of electron/main.ts with the given dev-server env, then
 * waits for the app-ready callback to finish creating the window.
 */
async function loadMain(
  devServerUrl?: string,
  mockSteamworks: (() => Record<string, unknown>) | null = steamworksModuleFactory,
) {
  if (devServerUrl === undefined) {
    delete process.env.VITE_DEV_SERVER_URL;
  } else {
    process.env.VITE_DEV_SERVER_URL = devServerUrl;
  }
  vi.resetModules();
  // doMock (rather than a hoisted vi.mock) so individual tests can swap in a
  // throwing factory to simulate a native-binding load failure.
  if (mockSteamworks !== null) {
    vi.doMock('steamworks.js', mockSteamworks);
  }
  await import('../electron/main');
  // main.ts fires the overlay setup as a fire-and-forget dynamic import at
  // module evaluation; let it settle before assertions run.
  await vi.dynamicImportSettled();
  const results = mocks.whenReady.mock.results;
  await results[results.length - 1].value;
}

/** The options the main process passed to the BrowserWindow constructor. */
function windowOptions(): WindowOptions['webPreferences'] {
  const [options] = mocks.electronBrowser.mock.calls[0];
  return (options as WindowOptions).webPreferences;
}

/** Runs the main-process handler registered for the given event. */
function handlerFor(event: string): () => void {
  const call = mocks.on.mock.calls.find(([name]) => name === event);
  expect(call, `no handler registered for "${event}"`).toBeDefined();
  return call![1];
}

describe('electron/main', () => {
  const originalUrl = process.env.VITE_DEV_SERVER_URL;
  const originalDebug = process.env.ELECTRON_DEBUG;
  const originalAppId = process.env.STEAM_APP_ID;
  const originalPlatform = process.platform;

  beforeEach(() => {
    vi.clearAllMocks();
    // clearAllMocks only resets call history, not return values, so any
    // mockReturnValue a previous test set would otherwise leak into this one.
    mocks.getAllWindows.mockReturnValue([mocks.win]);
    // Default: Steam available. Individual tests override via mockReturnValue.
    mocks.steam.init.mockReturnValue({
      available: true,
      appId: 480,
      identity: { steamId: '76561198000000002', personaName: 'Kevin' },
      error: null,
    });
    mocks.steam.on.mockReturnValue(() => {});
  });

  afterEach(() => {
    if (originalUrl === undefined) {
      delete process.env.VITE_DEV_SERVER_URL;
    } else {
      process.env.VITE_DEV_SERVER_URL = originalUrl;
    }
    if (originalDebug === undefined) {
      delete process.env.ELECTRON_DEBUG;
    } else {
      process.env.ELECTRON_DEBUG = originalDebug;
    }
    if (originalAppId === undefined) {
      delete process.env.STEAM_APP_ID;
    } else {
      process.env.STEAM_APP_ID = originalAppId;
    }
    Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true });
  });

  it('isolates the renderer from Node', async () => {
    await loadMain();

    const webPreferences = windowOptions();
    expect(webPreferences.contextIsolation).toBe(true);
    expect(webPreferences.nodeIntegration).toBe(false);
  });

  it('resolves the preload as a sibling of the main script', async () => {
    await loadMain();

    const { preload } = windowOptions();
    // main and preload are always bundled into the same directory
    // (dist-electron/), so the preload is looked up next to the running main
    // script. Under test __dirname is the source electron/ folder rather than
    // the bundle output, which is exactly what this asserts.
    expect(preload.endsWith(join('', 'preload.cjs'))).toBe(true);
    expect(dirname(preload)).toBe(join(root, 'electron'));
  });

  it('loads the Vite dev server when one is configured', async () => {
    await loadMain('http://localhost:5173/');

    expect(mocks.win.loadURL).toHaveBeenCalledWith('http://localhost:5173/');
    expect(mocks.win.loadFile).not.toHaveBeenCalled();
  });

  it('loads the built renderer off disk otherwise', async () => {
    await loadMain();

    expect(mocks.win.loadURL).not.toHaveBeenCalled();
    // __dirname is the dist-electron output dir, so dist/ is one level up.
    expect(mocks.win.loadFile).toHaveBeenCalledWith(
      expect.stringContaining(join('dist', 'index.html')),
    );
  });

  it('opens devtools when ELECTRON_DEBUG is set', async () => {
    process.env.ELECTRON_DEBUG = '1';
    await loadMain();

    expect(mocks.win.webContents.openDevTools).toHaveBeenCalledWith({ mode: 'detach' });
  });

  it('leaves devtools closed by default', async () => {
    delete process.env.ELECTRON_DEBUG;
    await loadMain();

    expect(mocks.win.webContents.openDevTools).not.toHaveBeenCalled();
  });

  it('routes new-window requests to the system browser', async () => {
    await loadMain();

    const [handler] = mocks.win.webContents.setWindowOpenHandler.mock.calls[0];
    expect(handler({ url: 'https://babylonjs.com' })).toEqual({ action: 'deny' });
    expect(mocks.openExternal).toHaveBeenCalledWith('https://babylonjs.com');
  });

  it('recreates the window when macOS activates with none open', async () => {
    await loadMain();
    mocks.getAllWindows.mockReturnValue([]);

    handlerFor('activate')();

    expect(mocks.electronBrowser).toHaveBeenCalledTimes(2);
  });

  it('does not recreate the window when one is already open', async () => {
    await loadMain();

    handlerFor('activate')();

    expect(mocks.electronBrowser).toHaveBeenCalledTimes(1);
  });

  it('quits when the last window closes on Windows and Linux', async () => {
    await loadMain();

    Object.defineProperty(process, 'platform', { value: 'win32', configurable: true });
    handlerFor('window-all-closed')();

    expect(mocks.quit).toHaveBeenCalledTimes(1);
  });

  it('stays alive when the last window closes on macOS', async () => {
    await loadMain();

    Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true });
    handlerFor('window-all-closed')();

    expect(mocks.quit).not.toHaveBeenCalled();
  });

  it('initializes Steam with the resolved app id after the window is ready', async () => {
    await loadMain();

    expect(mocks.steam.init).toHaveBeenCalledWith(480);
  });

  it('honors a STEAM_APP_ID override', async () => {
    process.env.STEAM_APP_ID = '730';
    await loadMain();

    expect(mocks.steam.init).toHaveBeenCalledWith(730);
  });

  it('creates the window even when Steam is unavailable', async () => {
    mocks.steam.init.mockReturnValue({
      available: false,
      appId: 480,
      identity: null,
      error: 'Steam client not running',
    });
    await loadMain();

    expect(mocks.electronBrowser).toHaveBeenCalledTimes(1);
  });

  it('degrades gracefully when the steamworks.js native binding fails to load', async () => {
    mocks.steam.init.mockReturnValue({
      available: false,
      appId: 480,
      identity: null,
      error: 'steamworks.js module unavailable',
    });
    await loadMain(undefined, () => {
      throw new Error('native binding missing');
    });

    // Window still created, manager still constructed (with a null module),
    // and init still attempted — the failure is logged, never fatal.
    expect(mocks.electronBrowser).toHaveBeenCalledTimes(1);
    expect(mocks.SteamManager).toHaveBeenCalledWith(null);
    expect(mocks.steam.init).toHaveBeenCalledWith(480);
  });

  it('attempts the Steam overlay at module load', async () => {
    await loadMain();

    // The overlay needs Chromium switches appended before app ready, so main
    // fires it at module evaluation rather than after Steam init.
    expect(mocks.electronEnableOverlay).toHaveBeenCalledTimes(1);
  });

  it('registers an ipc handler for every steam invoke channel', async () => {
    await loadMain();

    const channels = mocks.ipcHandle.mock.calls.map(([channel]) => channel);
    expect(channels).toEqual(
      expect.arrayContaining(
        Object.values(SteamIpc).filter((channel) => channel !== SteamIpc.events),
      ),
    );
  });

  it('forwards manager events to every window on the push channel', async () => {
    await loadMain();

    const [pattern, handler] = mocks.steam.on.mock.calls[0];
    expect(pattern).toBe('*');
    handler({ type: 'error', message: 'boom' });

    expect(mocks.win.webContents.send).toHaveBeenCalledWith('steam:event', {
      type: 'error',
      message: 'boom',
    });
  });

  it('shuts Steam down and stops the fan-out on before-quit', async () => {
    const unsubscribe = vi.fn();
    mocks.steam.on.mockReturnValue(unsubscribe);
    await loadMain();

    handlerFor('before-quit')();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(mocks.steam.shutdown).toHaveBeenCalledTimes(1);
  });

  it('wires every ipc handler to the matching manager method', async () => {
    await loadMain();

    const handlers = new Map<string, (...args: unknown[]) => unknown>(
      mocks.ipcHandle.mock.calls.map(([channel, handler]) => [
        channel as string,
        handler as (...args: unknown[]) => unknown,
      ]),
    );

    await handlers.get('steam:status')!({}, undefined);
    expect(mocks.steam.getStatus).toHaveBeenCalledTimes(1);

    await handlers.get('steam:host')!({}, { serverName: 'smoke' });
    expect(mocks.steam.hostSession).toHaveBeenCalledWith({ serverName: 'smoke' });

    await handlers.get('steam:find-sessions')!({}, 5);
    expect(mocks.steam.findSessions).toHaveBeenCalledWith(5);

    await handlers.get('steam:join')!({}, '123');
    expect(mocks.steam.joinSession).toHaveBeenCalledWith('123');

    await handlers.get('steam:leave')!({});
    expect(mocks.steam.leaveSession).toHaveBeenCalledTimes(1);

    // The renderer sends number[]; main rebuilds the Uint8Array for the SDK.
    await handlers.get('steam:send')!({}, [1, 2, 3]);
    const [sent] = mocks.steam.sendToLobby.mock.calls[0];
    expect(sent).toBeInstanceOf(Uint8Array);
    expect(Array.from(sent as Uint8Array)).toEqual([1, 2, 3]);

    await handlers.get('steam:auth-ticket')!({});
    expect(mocks.steam.getAuthTicket).toHaveBeenCalledTimes(1);
  });

  it('logs instead of dying when app ready rejects', async () => {
    const error = new Error('ready failed');
    mocks.whenReady.mockRejectedValueOnce(error);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    // loadMain re-awaits the raw whenReady promise, so it rejects too; the
    // point is that main.ts's own .catch logged instead of crashing.
    await expect(loadMain()).rejects.toThrow('ready failed');

    expect(consoleError).toHaveBeenCalledWith(
      'Failed to start the Orbit Second Stage main process:',
      error,
    );
    consoleError.mockRestore();
  });
});
