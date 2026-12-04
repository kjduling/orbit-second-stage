import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { type AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { Scene } from '@babylonjs/core/scene';
import { StageManager } from '@orbit-second-stage/engine';
import { GameStage } from '../src/Stages/GameStage';
import { Logger, LogLevel } from '@orbit-second-stage/logger';

/**
 * The mocked importer.
 *
 * Only the module that declares ImportMeshAsync is replaced, so every other
 * Babylon export stays real: Scene, NullEngine, MeshBuilder and friends are
 * the genuine implementations, and GameStage reaches the importer through the
 * same explicit entry point the app uses, so the mock intercepts exactly that
 * one boundary. Declared at module scope because vitest hoists vi.mock above
 * the imports it guards.
 */
const { importMeshAsyncMock } = vi.hoisted(() => ({ importMeshAsyncMock: vi.fn() }));

vi.mock('@babylonjs/core/Loading/sceneLoader', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@babylonjs/core/Loading/sceneLoader')>();
    return { ...actual, ImportMeshAsync: importMeshAsyncMock };
});

/**
 * The built-in loaders are registered once at app startup, not per stage. The
 * dynamic entry point is mocked so a test can prove GameStage.awake() never
 * touches it: if the call is ever moved back into the stage, this spy fires
 * and the assertion fails.
 */
const { registerBuiltInLoadersMock } = vi.hoisted(() => ({ registerBuiltInLoadersMock: vi.fn() }));

vi.mock('@babylonjs/loaders/dynamic', () => ({
    registerBuiltInLoaders: registerBuiltInLoadersMock
}));

/**
 * Test suite for the GameStage asset loading path.
 *
 * The defect: loadKitchenCounters(), loadItems() and the player's visual
 * factory all reached for `result.meshes[0]` on the raw ImportMeshAsync
 * result. A .glb that fails to load (missing file, bad URL, network) rejects
 * and takes GameStage.start() down with it; a .glb that resolves with an empty
 * meshes array throws `Cannot read properties of undefined` instead. Either
 * way one unobtainable asset aborted stage startup, and the error said nothing
 * about which model was responsible.
 *
 * The contract these tests hold the code to:
 *   1. No load failure - rejection or empty result - escapes start().
 *   2. Every failure is logged with the URL that caused it, and the remaining
 *      assets still load.
 *   3. The happy path is unchanged: a model that loads is positioned, added to
 *      the shadow generator and put through the material adjustment.
 *   4. With every model load failing, start() still completes and
 *      applyPostProcessingEffects() still runs.
 *
 * Strategy: the stage is real and runs its real awake()/start() lifecycle
 * against a NullEngine, so the scene, camera, lights, shadow generator and
 * post-processing pipeline that startup depends on are all genuine. Only
 * ImportMeshAsync is replaced - the one boundary the tests need to control -
 * because everything under test is what GameStage does with the importer's
 * result, not how Babylon parses a .glb. Logger is spied on rather than read
 * from the console so the assertions survive a log level that suppresses
 * output.
 */
describe('GameStage asset loading', () => {
    /** Delta time of a nominal 60 FPS frame, used to drive one stage frame. */
    const FRAME_DT = 0.016;

    /** Stages created by the current test, torn down afterwards. */
    let createdStages: GameStage[] = [];

    beforeAll(() => {
        // GameStage.awake() reads its engine from the StageManager singleton.
        StageManager.initialize(new NullEngine());

        // Silence Logger output for this file. The spies created per test
        // intercept before the level check, so assertions are unaffected.
        Logger.setLogLevel(LogLevel.NONE);
    });

    beforeEach(() => {
        importMeshAsyncMock.mockReset();
        registerBuiltInLoadersMock.mockReset();
        createdStages = [];
    });

    afterEach(async () => {
        // Disposal settles any lifecycle catch-up still in flight (the player
        // visual loads during the GameObject's awake, which the stage queues)
        // before disposing the scene, so a test cannot leak a pending promise.
        await Promise.all(createdStages.map(stage => stage.dispose().catch(() => undefined)));
        createdStages = [];
        vi.restoreAllMocks();
    });

    /**
     * Derives a stable mesh name from a model URL: './models/Tomato_Visual.glb'
     * becomes 'Tomato_Visual'. Tests use it both to build the mocked import
     * result and to look the mesh up in the scene afterwards, so an assertion
     * can never pass against a differently named mesh.
     * @param url Model URL passed to the mocked importer
     * @returns The mesh name the mock will register in the scene
     */
    const visualName = (url: string): string => (url.split('/').pop() ?? '').replace(/\.glb$/, '');

    /**
     * Builds a successful import result containing one box named after the
     * model, so the mock behaves like a load that found exactly one mesh.
     * @param url Model URL passed to the mocked importer
     * @param scene Scene to create the box in
     * @returns A result shaped like ImportMeshAsync's success value
     */
    const successfulImport = (url: string, scene: Scene): { meshes: AbstractMesh[] } => ({
        meshes: [MeshBuilder.CreateBox(visualName(url), {}, scene)]
    });

    /**
     * Creates a GameStage that has completed its real awake(): scene, camera,
     * lights, ground, input system and shadow generator are all in place, so
     * start() runs exactly as it does in production. Each stage gets its own
     * scene on the shared NullEngine.
     * @returns The awoken stage, registered for disposal
     */
    const createStage = async (): Promise<GameStage> => {
        const stage = new GameStage();
        createdStages.push(stage);
        await stage.awake();
        return stage;
    };

    /**
     * Runs one stage frame after start().
     *
     * addGameObject() queues the player's awake/start as a catch-up promise
     * rather than awaiting it, so anything asserted about the player - its
     * visual load, its component lifecycle - is only guaranteed settled after
     * a frame has drained that queue. Waiting on the frame instead of on an
     * arbitrary timeout keeps the tests deterministic.
     * @param stage The stage whose catch-up queue should drain
     */
    const settleLifecycle = async (stage: GameStage): Promise<void> => {
        await stage.update(FRAME_DT);
    };

    describe('empty or rejected import results', () => {
        /**
         * Acceptance: a model import returning an empty meshes array does not
         * throw, the stage continues loading the remaining assets, and a
         * warning identifies the model that produced nothing.
         */
        it('skips a model that resolves without meshes and keeps loading the rest', async () => {
            const warnSpy = vi.spyOn(Logger, 'warn');
            importMeshAsyncMock.mockImplementation((url: string, scene: Scene) =>
                url.includes('ClearCounter')
                    ? Promise.resolve({ meshes: [] })
                    : Promise.resolve(successfulImport(url, scene))
            );

            const stage = await createStage();
            await stage.start();
            await settleLifecycle(stage);

            // The failed asset is reported by name, and nothing from it exists.
            expect(warnSpy).toHaveBeenCalledWith(
                expect.stringContaining('ClearCounter_Visual.glb')
            );
            expect(stage.scene.getMeshByName('ClearCounter_Visual')).toBeNull();

            // ...while every other asset was still attempted and landed.
            expect(importMeshAsyncMock).toHaveBeenCalledTimes(6);
            for (const name of [
                'CuttingCounter_Visual',
                'StoveCounter_Visual',
                'Tomato_Visual',
                'Cabbage_Visual',
                'PlayerVisual'
            ]) {
                expect(stage.scene.getMeshByName(name)).not.toBeNull();
            }

            expect(stage.started).toBe(true);
        });

        /**
         * Acceptance: an ImportMeshAsync rejection is caught, logged through
         * Logger.error together with the error itself, and the stage skips
         * that asset instead of failing GameStage.start(). The assertion is
         * made on the resolved start(), so a regression that lets the
         * rejection escape fails this test outright.
         */
        it('catches a rejected import, logs it with the URL, and continues', async () => {
            const errorSpy = vi.spyOn(Logger, 'error');
            const failure = new Error('404 Not Found');
            importMeshAsyncMock.mockImplementation((url: string, scene: Scene) =>
                url.includes('ClearCounter')
                    ? Promise.reject(failure)
                    : Promise.resolve(successfulImport(url, scene))
            );

            const stage = await createStage();
            await stage.start();
            await settleLifecycle(stage);

            // The rejection is reported against the model that caused it and
            // carries the original error, so the log alone is diagnosable.
            expect(errorSpy).toHaveBeenCalledWith(
                expect.stringContaining('ClearCounter_Visual.glb'),
                failure
            );

            // Loading continued past the failure.
            expect(stage.scene.getMeshByName('CuttingCounter_Visual')).not.toBeNull();
            expect(stage.scene.getMeshByName('Tomato_Visual')).not.toBeNull();
            expect(stage.started).toBe(true);
        });

        /**
         * Acceptance: when every model load fails, GameStage.start() still
         * completes and applyPostProcessingEffects() still runs. Post
         * processing is observable through the scene's pipeline manager, so
         * the test proves the tail of start() executed rather than merely
         * that start() resolved.
         */
        it('completes start() and still applies post processing when every load fails', async () => {
            const errorSpy = vi.spyOn(Logger, 'error');
            importMeshAsyncMock.mockImplementation(() =>
                Promise.reject(new Error('network down'))
            );

            const stage = await createStage();

            await stage.start();
            await settleLifecycle(stage);

            expect(stage.started).toBe(true);

            // The player is still registered despite having no visual.
            expect(stage.gameObjects).toHaveLength(1);
            expect(stage.gameObjects[0].awakeCalled).toBe(true);
            expect(stage.gameObjects[0].startCalled).toBe(true);

            // applyPostProcessingEffects() created its pipeline: the end of
            // start() ran even though nothing loaded.
            const pipelines = stage.scene.postProcessRenderPipelineManager
                .supportedPipelines
                .map(pipeline => pipeline.name);
            expect(pipelines).toContain('default');

            // Once the player's queued lifecycle has settled, every one of the
            // six imports - five stage assets plus the player visual - has been
            // attempted and each failure has produced exactly one log entry.
            expect(errorSpy).toHaveBeenCalledTimes(6);
        });
    });

    describe('happy path', () => {
        /**
         * Acceptance: a successfully loaded counter is positioned, added to
         * the shadow generator and given the material adjustment, proving the
         * guard did not divert or drop the success path.
         *
         * The specular colour is deliberately seeded with a value the
         * adjustment overwrites (0.5 grey for a StandardMaterial), so a
         * code path that skips adjustMeshMaterials() cannot satisfy the
         * assertion by accident.
         */
        it('positions the mesh, registers it as a shadow caster, and adjusts its material', async () => {
            importMeshAsyncMock.mockImplementation((url: string, scene: Scene) => {
                const { meshes } = successfulImport(url, scene);
                const material = new StandardMaterial(`${visualName(url)}_material`, scene);
                material.specularColor = Color3.Red();
                meshes[0].material = material;
                return { meshes };
            });

            const stage = await createStage();
            await stage.start();

            const counter = stage.scene.getMeshByName('ClearCounter_Visual');
            expect(counter).not.toBeNull();

            // Positioned by the load, not left at the origin.
            expect(counter!.position.x).toBe(2);
            expect(counter!.position.z).toBe(2);

            // Added to the stage's shadow generator (created in awake()).
            const { _shadowGenerator: shadowGenerator } = stage as unknown as {
                _shadowGenerator: { getShadowMap(): { renderList?: AbstractMesh[] | null } | null }
            };
            const renderList = shadowGenerator.getShadowMap()?.renderList ?? [];
            expect(renderList).toContain(counter);

            // Material adjustment ran: red became the configured 0.5 grey.
            const material = counter!.material as StandardMaterial;
            expect(material.specularColor.r).toBeCloseTo(0.5);
            expect(material.specularColor.g).toBeCloseTo(0.5);
            expect(material.specularColor.b).toBeCloseTo(0.5);
        });
    });

    describe('startup responsibilities', () => {
        /**
         * Acceptance: loader registration is an app-startup concern, not a
         * stage's, so GameStage.awake() must not register the built-in loaders
         * itself — doing so would re-run the global side effect per stage.
         */
        it('does not register the built-in loaders during awake()', async () => {
            await createStage();

            expect(registerBuiltInLoadersMock).not.toHaveBeenCalled();
        });

        /**
         * Acceptance: the shadow generator is created in awake() before any
         * loader can reach it, so it is defined immediately after awake() and
         * the callers no longer need an optional-chaining guard.
         */
        it('has a shadow generator defined immediately after awake()', async () => {
            const stage = await createStage();

            const { _shadowGenerator: shadowGenerator } = stage as unknown as {
                _shadowGenerator?: unknown;
            };
            expect(shadowGenerator).toBeDefined();
        });
    });

    describe('player visual', () => {
        /**
         * The player's visual is loaded lazily by VisualComponent during the
         * GameObject's awake(), which the stage queues as a catch-up after
         * start(). A failing player load must therefore not disturb the
         * GameObject's lifecycle: it still awakes, still starts, and reports
         * the missing visual instead of throwing into the frame loop.
         */
        it('starts the player GameObject without a visual when its model fails', async () => {
            const errorSpy = vi.spyOn(Logger, 'error');
            const warnSpy = vi.spyOn(Logger, 'warn');
            importMeshAsyncMock.mockImplementation((url: string, scene: Scene) =>
                url.includes('PlayerVisual')
                    ? Promise.reject(new Error('PlayerVisual.glb missing'))
                    : Promise.resolve(successfulImport(url, scene))
            );

            const stage = await createStage();
            await stage.start();
            await settleLifecycle(stage);

            expect(errorSpy).toHaveBeenCalledWith(
                expect.stringContaining('PlayerVisual.glb'),
                expect.any(Error)
            );
            expect(warnSpy).toHaveBeenCalledWith(
                expect.stringContaining('Player')
            );

            // The GameObject itself is unharmed by the missing body.
            expect(stage.gameObjects).toHaveLength(1);
            expect(stage.gameObjects[0].awakeCalled).toBe(true);
            expect(stage.gameObjects[0].startCalled).toBe(true);
            expect(stage.scene.getMeshByName('PlayerVisual')).toBeNull();
        });
    });
});
