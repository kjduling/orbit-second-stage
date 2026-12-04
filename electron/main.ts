import { app, BrowserWindow, shell } from "electron";
import { join } from "node:path";

// Set by scripts/app-dev.mjs when the renderer is served by the Vite dev server.
// Empty in a packaged app, where the renderer is loaded from disk.
const devServerUrl = process.env.VITE_DEV_SERVER_URL;

// Set by the `app:*Dbg` scripts. Unlike the renderer's baked-in VITE_DEBUG, this
// is a runtime signal the main process reads to open devtools.
const isDebug = process.env.ELECTRON_DEBUG === "1";

const rendererDir = join(__dirname, "..", "dist");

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
        title: "Orbit Second Stage",
        backgroundColor: "#000000",
        webPreferences: {
            preload: join(__dirname, "preload.cjs"),
            // Keep the renderer isolated from Node; the preload is the only bridge.
            contextIsolation: true,
            nodeIntegration: false,
        },
    });

    if (devServerUrl) {
        void win.loadURL(devServerUrl);
    } else {
        void win.loadFile(join(rendererDir, "index.html"));
    }

    if (isDebug) {
        // Detached so the tooling does not cover the game it is inspecting.
        win.webContents.openDevTools({ mode: "detach" });
    }

    // Anything that wants a new window goes to the real browser instead.
    win.webContents.setWindowOpenHandler(({ url }) => {
        void shell.openExternal(url);
        return { action: "deny" };
    });

    return win;
}

app.whenReady()
    .then(() => {
        createWindow();

        // macOS keeps the app alive with no windows open.
        app.on("activate", () => {
            if (BrowserWindow.getAllWindows().length === 0) {
                createWindow();
            }
        });
    })
    .catch((error) => {
        // Ready never resolved, so no window exists to carry the failure. Log it
        // rather than letting the process die on an unhandled rejection.
        console.error("Failed to start the Orbit Second Stage main process:", error);
    });

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
    }
});
