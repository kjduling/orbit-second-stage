import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Test doubles for every boundary `Main.initialize()` reaches across.
 *
 * `Main` is the composition root: it builds a canvas and an engine, wires up the
 * StageManager, registers Babylon's loaders and starts the render loop. None of
 * that should pull a real GPU or a real Babylon engine into jsdom, so each
 * collaborator is replaced at the module boundary - `@orbit-second-stage/engine`, the two
 * engine candidates, the GameStage, the loader registrar and the Babylon logger
 * - and the spies below record the interaction. Declared with vi.hoisted because
 * vi.mock factories are lifted above the imports they stand in for.
 */
const {
    engine,
    scene,
    engineCreate,
    registerOnce,
    stageManagerInitialize,
    addStage,
    setActiveStage,
    getActiveScene,
    isDebugEnabled,
    gameStageConstructor,
    resetMocks,
} = vi.hoisted(() => {
    /**
     * The subset of the Babylon engine surface `Main` touches, each member a
     * spy. Keeping it this small documents the dependency: a call `Main` makes
     * that is not listed here would fail at runtime rather than pass silently.
     */
    const engine = {
        displayLoadingUI: vi.fn(),
        hideLoadingUI: vi.fn(),
        runRenderLoop: vi.fn<(callback: () => void) => void>(),
        resize: vi.fn(),
        switchFullscreen: vi.fn(),
    };

    /** The subset of the scene the render loop drives. */
    const scene = {
        render: vi.fn(),
    };

    const engineCreate = vi.fn<(canvas: unknown) => Promise<unknown>>();
    const registerOnce = vi.fn();
    const stageManagerInitialize = vi.fn<(engine: unknown) => unknown>();
    const addStage = vi.fn<(stage: unknown) => Promise<void>>();
    const setActiveStage = vi.fn<(stage: unknown) => Promise<void>>();
    const getActiveScene = vi.fn(() => null);
    const isDebugEnabled = vi.fn(() => false);
    const gameStageConstructor = vi.fn<(stage: unknown) => void>();

    /** Clears every recorded call and implementation between tests. */
    const resetMocks = (): void => {
        [
            ...Object.values(engine),
            scene.render,
            engineCreate,
            registerOnce,
            stageManagerInitialize,
            addStage,
            setActiveStage,
            getActiveScene,
            isDebugEnabled,
            gameStageConstructor,
        ].forEach((mock) => mock.mockReset());
    };

    return {
        engine,
        scene,
        engineCreate,
        registerOnce,
        stageManagerInitialize,
        addStage,
        setActiveStage,
        getActiveScene,
        isDebugEnabled,
        gameStageConstructor,
        resetMocks,
    };
});

// The engine factory and registrar are constructed by Main, so their stand-ins
// only need to expose the one method Main calls on each.
vi.mock("@orbit-second-stage/engine", () => ({
    EngineFactory: class {
        public create = engineCreate;
    },
    BuiltInLoaderRegistrar: class {
        public registerOnce = registerOnce;
    },
    StageManager: {
        initialize: stageManagerInitialize,
    },
    // The candidates would import real Babylon engines; Main only constructs
    // them, so empty classes are enough to keep those imports out of the test.
    WebGpuEngineCandidate: class { },
    WebGlEngineCandidate: class { },
}));

// The GameStage stand-in records its own construction and hands back the fake
// scene, which is all Main needs from it.
vi.mock("../src/Stages/GameStage", () => ({
    GameStage: class {
        public scene = scene;
        public constructor() {
            gameStageConstructor(this);
        }
    },
}));

// Debug mode is the switch that decides which log level production gets.
vi.mock("../src/debugMode", () => ({ isDebugEnabled }));

// Main registers the loaders through this module; replace it so no real loader
// is pulled in.
vi.mock("@babylonjs/loaders/dynamic", () => ({ registerBuiltInLoaders: vi.fn() }));

// A stand-in Babylon logger whose only relevant state is the LogLevels flag Main
// assigns.
vi.mock("@babylonjs/core/Misc/logger", () => ({
    Logger: class {
        public static LogLevels = 0;
    },
}));

// Side-effect-only imports in main.ts. Stubbed so importing Main does not run
// Babylon's loading-screen or debug-layer registration.
vi.mock("@babylonjs/core/Loading/loadingScreen", () => ({}));
vi.mock("@babylonjs/core/Debug/debugLayer", () => ({}));

import { Logger as BabylonLoggerClass } from "@babylonjs/core/Misc/logger";
import { Tools } from "@babylonjs/core/Misc/tools";
import { Logger, LogLevel, LogTimestampFormat } from "@orbit-second-stage/logger";
import { Main } from "../src/main";

/**
 * `Main.initialize()` is the app's composition root, so it is verified by
 * observing how it wires its collaborators together: the canvas it attaches,
 * the engine it builds and shows a loading screen on, the stage manager it binds
 * to that engine, the GameStage it adds and activates, and the render loop it
 * starts. Logger is the real implementation, spied on, because the log-level
 * contract is part of what startup owns.
 *
 * The failure cases cover both ends of the try block: a rejection from the
 * engine factory, before the engine field can be assigned, and a rejection from
 * stage activation, after it. Each must produce the error panel and rethrow the
 * original error rather than a secondary TypeError.
 */
describe("Main.initialize", () => {
    /**
     * Builds the stand-in returned by the mocked `StageManager.initialize`. A
     * fresh object per call keeps each `Main` bound to its own spies.
     */
    const stageManagerStub = () => ({ addStage, setActiveStage, getActiveScene });

    beforeEach(() => {
        resetMocks();
        document.body.innerHTML = "";

        // Defaults for the happy path; individual tests override as needed.
        BabylonLoggerClass.LogLevels = 0;
        isDebugEnabled.mockReturnValue(false);
        engineCreate.mockResolvedValue(engine);
        stageManagerInitialize.mockImplementation(stageManagerStub);
        addStage.mockResolvedValue(undefined);
        setActiveStage.mockResolvedValue(undefined);
        getActiveScene.mockReturnValue(null);

        // Keep Logger quiet while still observing how Main calls it.
        vi.spyOn(Logger, "info").mockImplementation(() => { });
        vi.spyOn(Logger, "warn").mockImplementation(() => { });
        vi.spyOn(Logger, "error").mockImplementation(() => { });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllEnvs();
    });

    it("attaches a styled, focusable canvas and wires the engine, stage and render loop together", async () => {
        const setTimestampFormatSpy = vi.spyOn(Logger, "setTimestampFormat");
        const setLogLevelSpy = vi.spyOn(Logger, "setLogLevel");
        const infoSpy = vi.spyOn(Logger, "info");

        await new Main().initialize();

        // Canvas: created, filled to the viewport, focusable, and in the DOM.
        const canvas = document.querySelector("canvas");
        expect(canvas).not.toBeNull();
        expect(canvas!.style.width).toBe("100%");
        expect(canvas!.style.height).toBe("100%");
        expect(canvas!.tabIndex).toBe(0);
        expect(document.body.contains(canvas)).toBe(true);

        // Logging is configured before anything else can log.
        expect(setTimestampFormatSpy).toHaveBeenCalledWith(LogTimestampFormat.ISO);
        expect(setLogLevelSpy).toHaveBeenCalledWith(LogLevel.TRACE);
        expect(setLogLevelSpy).toHaveBeenLastCalledWith(LogLevel.DEBUG);
        expect(BabylonLoggerClass.LogLevels).toBe(4);

        // The engine is built from the canvas, then the loading UI is shown
        // during startup and hidden once the stage is ready.
        expect(engineCreate).toHaveBeenCalledWith(canvas);
        expect(engine.displayLoadingUI).toHaveBeenCalledOnce();
        expect(engine.hideLoadingUI).toHaveBeenCalledOnce();

        // The stage manager is bound to that engine, the loaders are registered
        // once, and the GameStage is added and then activated.
        expect(stageManagerInitialize).toHaveBeenCalledWith(engine);
        expect(Tools.ScriptBaseUrl).toBe("https://cdn.babylonjs.com/");
        expect(registerOnce).toHaveBeenCalledOnce();
        const gameStage = gameStageConstructor.mock.calls[0][0];
        expect(addStage).toHaveBeenCalledWith(gameStage);
        expect(setActiveStage).toHaveBeenCalledWith(gameStage);

        // The render loop renders the stage's scene.
        expect(engine.runRenderLoop).toHaveBeenCalledOnce();
        const frame = engine.runRenderLoop.mock.calls[0][0];
        frame();
        expect(scene.render).toHaveBeenCalledOnce();

        expect(infoSpy).toHaveBeenCalledWith("Game initialized successfully");
    });

    it("uses ERROR level in a production build without debug mode", async () => {
        vi.stubEnv("PROD", true);
        isDebugEnabled.mockReturnValue(false);
        const setLogLevelSpy = vi.spyOn(Logger, "setLogLevel");

        await new Main().initialize();

        expect(setLogLevelSpy).toHaveBeenLastCalledWith(LogLevel.ERROR);
        expect(BabylonLoggerClass.LogLevels).toBe(1);
    });

    it("keeps DEBUG level in a production build when debug mode is on", async () => {
        vi.stubEnv("PROD", true);
        isDebugEnabled.mockReturnValue(true);
        const setLogLevelSpy = vi.spyOn(Logger, "setLogLevel");

        await new Main().initialize();

        expect(setLogLevelSpy).toHaveBeenLastCalledWith(LogLevel.DEBUG);
        expect(BabylonLoggerClass.LogLevels).toBe(4);
    });

    it("refocuses the canvas when it is clicked", async () => {
        await new Main().initialize();
        const canvas = document.querySelector("canvas")!;
        const focusSpy = vi.spyOn(canvas, "focus");

        canvas.dispatchEvent(new MouseEvent("click"));

        expect(focusSpy).toHaveBeenCalled();
    });

    it("shows an error panel and rethrows the original error when the engine cannot be created", async () => {
        const failure = new Error("no GPU available");
        engineCreate.mockRejectedValue(failure);
        const errorSpy = vi.spyOn(Logger, "error");

        await expect(new Main().initialize()).rejects.toBe(failure);

        expect(errorSpy).toHaveBeenCalledWith("Failed to initialize game", failure);

        const panel = document.body.querySelector("div");
        expect(panel).not.toBeNull();
        expect(panel!.textContent).toContain("Game Initialization Failed");
        expect(panel!.textContent).toContain("no GPU available");

        // No engine was ever built, so there is no loading UI to hide.
        expect(engine.hideLoadingUI).not.toHaveBeenCalled();
    });

    it("hides the loading UI and rethrows the original error when stage activation fails", async () => {
        const failure = new Error("stage activation failed");
        setActiveStage.mockRejectedValue(failure);
        const errorSpy = vi.spyOn(Logger, "error");

        await expect(new Main().initialize()).rejects.toBe(failure);

        expect(errorSpy).toHaveBeenCalledWith("Failed to initialize game", failure);
        expect(engine.displayLoadingUI).toHaveBeenCalledOnce();
        expect(engine.hideLoadingUI).toHaveBeenCalledOnce();
        expect(document.body.querySelector("div")).not.toBeNull();
    });
});
