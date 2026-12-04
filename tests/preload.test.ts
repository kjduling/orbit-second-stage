import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The preload is the only bridge between the renderer and the main process, so
 * what it exposes is a security decision rather than a convenience. These tests
 * pin both the shape of the bridge and the deliberate absence of anything wider.
 */
const mocks = vi.hoisted(() => ({ exposeInMainWorld: vi.fn() }));

vi.mock("electron", () => ({ contextBridge: { exposeInMainWorld: mocks.exposeInMainWorld } }));

async function loadPreload() {
    vi.resetModules();
    await import("../electron/preload");
    return mocks.exposeInMainWorld.mock.calls[0] as [string, Record<string, unknown>];
}

describe("electron/preload", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("exposes a single electronInfo key", async () => {
        const [key] = await loadPreload();
        expect(key).toBe("electronInfo");
        expect(mocks.exposeInMainWorld).toHaveBeenCalledTimes(1);
    });

    it("reports the platform and the Electron version", async () => {
        const [, payload] = await loadPreload();

        expect(payload).toEqual({
            platform: process.platform,
            electronVersion: process.versions.electron,
        });
    });

    it("does not leak the ipcRenderer into the renderer", async () => {
        const [, payload] = await loadPreload();

        // Exposing ipcRenderer would let any page script call into main.
        expect(payload).not.toHaveProperty("ipcRenderer");
        expect(Object.keys(payload).sort()).toEqual(["electronVersion", "platform"]);
    });
});