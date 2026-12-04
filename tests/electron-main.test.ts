import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { root } from "../scripts/electron-build.mjs";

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
        webContents: { setWindowOpenHandler: vi.fn(), openDevTools: vi.fn() },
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
    };
});

vi.mock("electron", () => ({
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
}));

/**
 * Imports a fresh copy of electron/main.ts with the given dev-server env, then
 * waits for the app-ready callback to finish creating the window.
 */
async function loadMain(devServerUrl?: string) {
    if (devServerUrl === undefined) {
        delete process.env.VITE_DEV_SERVER_URL;
    } else {
        process.env.VITE_DEV_SERVER_URL = devServerUrl;
    }
    vi.resetModules();
    await import("../electron/main");
    const results = mocks.whenReady.mock.results;
    await results[results.length - 1].value;
}

/** The options the main process passed to the BrowserWindow constructor. */
function windowOptions(): WindowOptions["webPreferences"] {
    const [options] = mocks.electronBrowser.mock.calls[0];
    return (options as WindowOptions).webPreferences;
}

/** Runs the main-process handler registered for the given event. */
function handlerFor(event: string): () => void {
    const call = mocks.on.mock.calls.find(([name]) => name === event);
    expect(call, `no handler registered for "${event}"`).toBeDefined();
    return call![1];
}

describe("electron/main", () => {
    const originalUrl = process.env.VITE_DEV_SERVER_URL;
    const originalDebug = process.env.ELECTRON_DEBUG;
    const originalPlatform = process.platform;

    beforeEach(() => {
        vi.clearAllMocks();
        // clearAllMocks only resets call history, not return values, so any
        // mockReturnValue a previous test set would otherwise leak into this one.
        mocks.getAllWindows.mockReturnValue([mocks.win]);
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
        Object.defineProperty(process, "platform", { value: originalPlatform, configurable: true });
    });

    it("isolates the renderer from Node", async () => {
        await loadMain();

        const webPreferences = windowOptions();
        expect(webPreferences.contextIsolation).toBe(true);
        expect(webPreferences.nodeIntegration).toBe(false);
    });

    it("resolves the preload as a sibling of the main script", async () => {
        await loadMain();

        const { preload } = windowOptions();
        // main and preload are always bundled into the same directory
        // (dist-electron/), so the preload is looked up next to the running main
        // script. Under test __dirname is the source electron/ folder rather than
        // the bundle output, which is exactly what this asserts.
        expect(preload.endsWith(join("", "preload.cjs"))).toBe(true);
        expect(dirname(preload)).toBe(join(root, "electron"));
    });

    it("loads the Vite dev server when one is configured", async () => {
        await loadMain("http://localhost:5173/");

        expect(mocks.win.loadURL).toHaveBeenCalledWith("http://localhost:5173/");
        expect(mocks.win.loadFile).not.toHaveBeenCalled();
    });

    it("loads the built renderer off disk otherwise", async () => {
        await loadMain();

        expect(mocks.win.loadURL).not.toHaveBeenCalled();
        // __dirname is the dist-electron output dir, so dist/ is one level up.
        expect(mocks.win.loadFile).toHaveBeenCalledWith(expect.stringContaining(join("dist", "index.html")));
    });

    it("opens devtools when ELECTRON_DEBUG is set", async () => {
        process.env.ELECTRON_DEBUG = "1";
        await loadMain();

        expect(mocks.win.webContents.openDevTools).toHaveBeenCalledWith({ mode: "detach" });
    });

    it("leaves devtools closed by default", async () => {
        delete process.env.ELECTRON_DEBUG;
        await loadMain();

        expect(mocks.win.webContents.openDevTools).not.toHaveBeenCalled();
    });

    it("routes new-window requests to the system browser", async () => {
        await loadMain();

        const [handler] = mocks.win.webContents.setWindowOpenHandler.mock.calls[0];
        expect(handler({ url: "https://babylonjs.com" })).toEqual({ action: "deny" });
        expect(mocks.openExternal).toHaveBeenCalledWith("https://babylonjs.com");
    });

    it("recreates the window when macOS activates with none open", async () => {
        await loadMain();
        mocks.getAllWindows.mockReturnValue([]);

        handlerFor("activate")();

        expect(mocks.electronBrowser).toHaveBeenCalledTimes(2);
    });

    it("does not recreate the window when one is already open", async () => {
        await loadMain();

        handlerFor("activate")();

        expect(mocks.electronBrowser).toHaveBeenCalledTimes(1);
    });

    it("quits when the last window closes on Windows and Linux", async () => {
        await loadMain();

        Object.defineProperty(process, "platform", { value: "win32", configurable: true });
        handlerFor("window-all-closed")();

        expect(mocks.quit).toHaveBeenCalledTimes(1);
    });

    it("stays alive when the last window closes on macOS", async () => {
        await loadMain();

        Object.defineProperty(process, "platform", { value: "darwin", configurable: true });
        handlerFor("window-all-closed")();

        expect(mocks.quit).not.toHaveBeenCalled();
    });
});