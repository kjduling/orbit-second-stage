import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Mocked Babylon engine entry points.
 *
 * The candidates reach each engine through the same explicit subpath the app
 * uses, so replacing those two modules is enough to observe which engine is
 * built and the options it receives. `IsSupportedAsync` is a static getter on
 * WebGPUEngine, so the mock mirrors it with a getter rather than a plain
 * property. Declared with vi.hoisted because vi.mock is hoisted above the import
 * under test.
 */
const { IsSupportedAsyncMock, CreateAsyncMock, EngineMock } = vi.hoisted(() => ({
    IsSupportedAsyncMock: vi.fn(),
    CreateAsyncMock: vi.fn(),
    EngineMock: vi.fn(),
}));

vi.mock("@babylonjs/core/Engines/webgpuEngine", () => ({
    WebGPUEngine: {
        get IsSupportedAsync() {
            return IsSupportedAsyncMock();
        },
        CreateAsync: CreateAsyncMock,
    },
}));

vi.mock("@babylonjs/core/Engines/engine", () => ({ Engine: EngineMock }));

import { WebGpuEngineCandidate } from "../src/engines/WebGpuEngineCandidate";
import { WebGlEngineCandidate } from "../src/engines/WebGlEngineCandidate";
import { WEBGL_ENGINE_OPTIONS, WEBGPU_ENGINE_OPTIONS } from "../src/engines/engineOptions";

/**
 * The candidates are the app's Babylon-facing half of the engine strategy:
 * EngineFactory (in @orbit-second-stage/engine) sequences them without ever importing an
 * engine. These tests hold each candidate to the one engine it claims to build -
 * so no log or name can claim WebGPU while constructing WebGL - and to the
 * options that engine should receive.
 */
describe("WebGpuEngineCandidate", () => {
    beforeEach(() => {
        IsSupportedAsyncMock.mockReset();
        CreateAsyncMock.mockReset();
    });

    it("names the engine it builds", () => {
        expect(new WebGpuEngineCandidate().name).toBe("WebGPU");
    });

    it("reports WebGPU support from the adapter probe", async () => {
        IsSupportedAsyncMock.mockResolvedValue(true);

        await expect(new WebGpuEngineCandidate().isSupported()).resolves.toBe(true);
    });

    it("builds the WebGPU engine with the WebGPU options", async () => {
        const engine = { id: "webgpu" };
        CreateAsyncMock.mockResolvedValue(engine);
        const canvas = {} as HTMLCanvasElement;

        await expect(new WebGpuEngineCandidate().create(canvas)).resolves.toBe(engine);
        expect(CreateAsyncMock).toHaveBeenCalledWith(canvas, WEBGPU_ENGINE_OPTIONS);
        expect(EngineMock).not.toHaveBeenCalled();
    });
});

describe("WebGlEngineCandidate", () => {
    beforeEach(() => {
        EngineMock.mockReset();
    });

    it("names the engine it builds", () => {
        expect(new WebGlEngineCandidate().name).toBe("WebGL");
    });

    it("is always supported, as the fallback", () => {
        expect(new WebGlEngineCandidate().isSupported()).toBe(true);
    });

    it("builds the WebGL engine with the WebGL options", () => {
        const engine = { id: "webgl" };
        EngineMock.mockImplementation(function () {
            return engine;
        });
        const canvas = {} as HTMLCanvasElement;

        expect(new WebGlEngineCandidate().create(canvas)).toBe(engine);
        expect(EngineMock).toHaveBeenCalledWith(canvas, true, WEBGL_ENGINE_OPTIONS, true);
    });
});

describe("engine options", () => {
    it("applies the same engine-agnostic options to both engines", () => {
        const sharedOptions = {
            antialias: true,
            adaptToDeviceRatio: true,
            audioEngine: true,
            useHighPrecisionMatrix: true,
            premultipliedAlpha: true,
            doNotHandleContextLost: false,
            stencil: true,
            powerPreference: "high-performance",
        };

        expect(WEBGL_ENGINE_OPTIONS).toMatchObject(sharedOptions);
        expect(WEBGPU_ENGINE_OPTIONS).toMatchObject(sharedOptions);
    });

    it("keeps the WebGL-only context options off the WebGPU engine", () => {
        expect(WEBGL_ENGINE_OPTIONS).toMatchObject({ preserveDrawingBuffer: true, alpha: true });
        expect(WEBGPU_ENGINE_OPTIONS).not.toHaveProperty("preserveDrawingBuffer");
        expect(WEBGPU_ENGINE_OPTIONS).not.toHaveProperty("alpha");
    });
});
