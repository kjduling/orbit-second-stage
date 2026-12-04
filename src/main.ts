import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine";
import { Logger as BabylonLoggerClass } from "@babylonjs/core/Misc/logger";
import { Tools } from "@babylonjs/core/Misc/tools";
import type { Scene } from "@babylonjs/core/scene";
// Side-effect import: registers Babylon's default loading screen, used by the
// engine.displayLoadingUI()/hideLoadingUI() calls below. The @babylonjs/core
// barrel used to pull this in; without it those calls throw
// "LoadingScreen needs to be imported before as it contains a side-effect...".
import "@babylonjs/core/Loading/loadingScreen";
// Side-effect import: in @babylonjs/core 9, Scene.prototype.debugLayer is only
// installed when this module is loaded (it calls RegisterDebugLayer()). The
// narrow subpath imports used elsewhere never touch @babylonjs/core/Debug, so
// without this import scene.debugLayer stayed undefined and the inspector
// shortcut (Ctrl+Shift+Alt+I) threw "Cannot read properties of undefined
// (reading 'isVisible')" before it could dynamically import the inspector.
// Importing the inspector alone is not enough: the handler reads debugLayer
// before the dynamic import resolves. This module is in @babylonjs/core's
// sideEffects allowlist, so it also survives the production build.
import "@babylonjs/core/Debug/debugLayer";
import {
    StageManager,
    EngineFactory,
    BuiltInLoaderRegistrar,
    WebGpuEngineCandidate,
    WebGlEngineCandidate,
} from "@orbit-second-stage/engine";
import { GameStage } from "./Stages/GameStage";
import { isDebugEnabled } from "./debugMode";
import { registerBuiltInLoaders } from "@babylonjs/loaders/dynamic";
import { Logger, LogLevel, LogTimestampFormat } from "@orbit-second-stage/logger";

/**
 * Main class for the Orbit Second Stage Babylon.js game
 * Handles canvas creation, engine initialization, and StageManager setup
 */
export class Main {
    private engine!: AbstractEngine;
    private canvas!: HTMLCanvasElement;
    private stageManager!: StageManager;

    /** Prefers WebGPU, falling back to WebGL where it is unsupported. */
    private readonly engineFactory = new EngineFactory([
        new WebGpuEngineCandidate(),
        new WebGlEngineCandidate(),
    ]);

    /** Registers Babylon's built-in scene loaders once, before any stage loads a model. */
    private readonly loaderRegistrar = new BuiltInLoaderRegistrar(registerBuiltInLoaders);

    /**
     * Initializes game by creating canvas, engine, and StageManager
     * Sets up event listeners and starts render loop
     */
    public async initialize(): Promise<void> {
        try {
            Logger.setTimestampFormat(LogTimestampFormat.ISO);
            Logger.setLogLevel(LogLevel.TRACE);

            // Set BabylonJS logger to DEBUG level equivalent
            // In production, only show errors and warnings from BabylonJS unless debug is enabled
            const debugEnabled = isDebugEnabled();
            if (import.meta.env.PROD && !debugEnabled) {
                BabylonLoggerClass.LogLevels = 1; // ERROR level only
                Logger.setLogLevel(LogLevel.ERROR);
            } else {
                BabylonLoggerClass.LogLevels = 4; // DEBUG level in development or when debug is enabled
                Logger.setLogLevel(LogLevel.DEBUG);
            }

            this.canvas = document.createElement("canvas");
            this.canvas.style.width = '100%';
            this.canvas.style.height = '100%';
            this.canvas.tabIndex = 0; // Make canvas focusable
            document.body.appendChild(this.canvas);
            this.canvas.focus(); // Ensure canvas has focus for input

            // Add click listener to ensure canvas stays focused
            this.canvas.addEventListener('click', () => {
                this.canvas.focus();
            });
            // Create the rendering engine. The factory prefers WebGPU and falls
            // back to the WebGL engine when WebGPU is unsupported or fails to
            // initialise.
            this.engine = await this.engineFactory.create(this.canvas);

            // Display loading screen immediately
            // Shows Babylon.js default loading UI while stage initializes
            this.engine.displayLoadingUI();

            // Initialize StageManager
            this.stageManager = StageManager.initialize(this.engine);

            // Point Babylon's script loader to the unversioned CDN root.
            // Babylon 9.31.0 rewrites CDN URLs to /v9.31.0/... which 404s because
            // version-specific CDN assets are not yet deployed upstream. Setting
            // ScriptBaseUrl overrides that prefix and routes decoder requests
            // (such as meshopt_decoder.js) directly to https://cdn.babylonjs.com/.
            Tools.ScriptBaseUrl = "https://cdn.babylonjs.com/";

            // Register Babylon's built-in scene loaders once per process, before
            // any stage can import a model. This used to run inside
            // GameStage.awake(), so every stage re-ran it.
            this.loaderRegistrar.registerOnce();

            // Create and setup GameStage
            const gameStage = new GameStage();
            // Await the full registration: setActiveStage may call start()
            // before start sees the scene awake() created. StageManager also
            // enforces this ordering itself, but awaiting here keeps the
            // contract visible at the startup path.
            await this.stageManager.addStage(gameStage);
            await this.stageManager.setActiveStage(gameStage);

            const scene = gameStage.scene;

            // Hide loading screen - stage is ready to render
            // Hides Babylon.js loading UI after all initialization is complete
            this.engine.hideLoadingUI();

            this.onSceneCreated(scene);

            Logger.info('Game initialized successfully');
        } catch (error) {
            Logger.error('Failed to initialize game', error);

            // Display user-friendly error message
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            const errorDiv = document.createElement('div');
            errorDiv.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: #ff4444;
                color: white;
                padding: 20px;
                border-radius: 8px;
                font-family: Arial, sans-serif;
                text-align: center;
                z-index: 1000;
            `;
            errorDiv.innerHTML = `
                <h2>Game Initialization Failed</h2>
                <p>${errorMessage}</p>
                <button onclick="location.reload()" style="
                    background: white;
                    color: #ff4444;
                    border: none;
                    padding: 10px 20px;
                    border-radius: 4px;
                    cursor: pointer;
                    margin-top: 10px;
                ">Reload</button>
            `;
            document.body.appendChild(errorDiv);

            // Hide loading screen even if initialization failed
            // Ensures loading UI doesn't remain visible on error. The engine may
            // be absent - engineFactory.create() can reject before the field is
            // assigned - so the optional call keeps this handler from throwing a
            // TypeError that would mask the original failure.
            this.engine?.hideLoadingUI();

            throw error;
        }
    }

    /**
     * Called when scene is successfully created
     * Sets up event listeners, and starts rendering
     * @param scene The created Babylon.js scene
     */
    private onSceneCreated(scene: Scene): void {
        this.setupEventListeners();

        this.engine.runRenderLoop(() => {
            scene.render();
        });
    }

    /**
     * Sets up global event listeners for window resize and keyboard shortcuts
     * Handles fullscreen toggle and debug layer visibility
     */
    private setupEventListeners(): void {
        globalThis.addEventListener("resize", () => {
            this.engine.resize();
        });

        globalThis.addEventListener("keydown", (ev) => {
            // Shift+Ctrl+Alt+F
            if (ev.shiftKey && ev.ctrlKey && ev.altKey && ev.code === "KeyF") {
                this.engine.switchFullscreen(false);
            }
            // Shift+Ctrl+Alt+I
            if (!import.meta.env.PROD || isDebugEnabled()) {
                if (ev.shiftKey && ev.ctrlKey && ev.altKey && ev.code === "KeyI") {
                    const activeScene = this.stageManager.getActiveScene();
                    if (activeScene?.debugLayer.isVisible()) {
                        activeScene.debugLayer.hide();
                    } else if (activeScene) {
                        // Dynamically import inspector only when needed. This is
                        // the one deliberate package-root import: @babylonjs/inspector's
                        // export map exposes only the full "." entry, and the debug
                        // layer needs the full inspector. Being dynamic, it never
                        // enters the initial bundle.
                        import("@babylonjs/inspector")
                            .then(() => activeScene.debugLayer.show())
                            .catch((error) => {
                                Logger.warn("Failed to load the Babylon inspector", error);
                            });
                    }
                }
            }
        });
    }
}
