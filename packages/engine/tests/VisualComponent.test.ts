import { describe, it, expect, beforeEach, afterEach, vi, type Mock } from 'vitest';
import { VisualComponent } from '../src/components/VisualComponent.js';
import { GameObject } from '../src/GameObject.js';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh.js';
import type { Scene } from '@babylonjs/core/scene.js';
import { Logger } from '@orbit-second-stage/logger';

/**
 * Test suite for VisualComponent class
 *
 * VisualComponent owns exactly one visual: on awake it asks an injected factory
 * for a mesh, parents that mesh to the GameObject's transform, and on destroy
 * it disposes the mesh. The factory is a constructor argument (not a Scene the
 * component reaches into), so the whole lifecycle can be driven without a
 * Babylon Engine, a real Scene or a running game.
 *
 * Strategy: a fake GameObject exposing only the surface the component touches -
 * a transform whose getScene() returns a sentinel scene, plus a name - and a
 * vitest-mocked factory returning an observable mesh stand-in. The component
 * never reads pixels, so asserting on the parent link, the dispose call and the
 * null-mesh warning is the entire contract. A gated factory additionally proves
 * that awake() genuinely waits for the mesh rather than resolving early.
 */
describe('VisualComponent', () => {
    let scene: Scene;
    let transform: { getScene: () => Scene; parent: unknown };
    let gameObject: GameObject;
    let meshFactory: Mock<(scene: Scene) => Promise<AbstractMesh | null>>;
    let component: VisualComponent;

    /**
     * A mesh stand-in recording the parent link and the dispose calls the
     * component makes. Only the two members the component touches are exposed,
     * so a test that starts reading more would be forced to grow the fake.
     */
    const makeMesh = (): AbstractMesh =>
        ({
            parent: null,
            dispose: vi.fn()
        }) as unknown as AbstractMesh;

    beforeEach(() => {
        scene = {} as unknown as Scene;
        transform = { getScene: () => scene, parent: null };

        gameObject = {
            name: 'TestGameObject',
            transform,
            components: [],
            children: [],
            parent: undefined,
            addComponent: vi.fn(),
            awake: vi.fn(),
            start: vi.fn(),
            update: vi.fn(),
            earlyUpdate: vi.fn(),
            lateUpdate: vi.fn(),
            destroy: vi.fn()
        } as unknown as GameObject;

        meshFactory = vi.fn<(scene: Scene) => Promise<AbstractMesh | null>>();
        component = new VisualComponent(meshFactory);
        component.gameObject = gameObject;
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('awake', () => {
        /**
         * The factory is the seam between the component and the asset pipeline,
         * so it must receive the scene obtained from the GameObject's transform
         * and be invoked exactly once per awake.
         */
        it('should build the mesh from the factory using the transform scene', async () => {
            meshFactory.mockResolvedValue(makeMesh());

            await component.awake();

            expect(meshFactory).toHaveBeenCalledTimes(1);
            expect(meshFactory).toHaveBeenCalledWith(scene);
        });

        /**
         * The visual is only useful once it is attached to the GameObject's
         * transform; an orphaned mesh would render in world space and ignore the
         * GameObject's position.
         */
        it('should parent the created mesh to the GameObject transform', async () => {
            const mesh = makeMesh();
            meshFactory.mockResolvedValue(mesh);

            await component.awake();

            expect(mesh.parent).toBe(transform);
        });

        /**
         * Regression guard for the await chain: a factory that has not settled
         * must leave awake() pending. If the await were dropped, the component
         * would resolve before the mesh exists and the parenting would never
         * happen.
         */
        it('should not resolve until the factory has produced the mesh', async () => {
            const mesh = makeMesh();
            let release!: (value: AbstractMesh | null) => void;
            meshFactory.mockReturnValue(
                new Promise<AbstractMesh | null>(resolve => {
                    release = resolve;
                })
            );

            const awaking = component.awake();
            expect(mesh.parent).toBeNull();

            release(mesh);
            await awaking;

            expect(mesh.parent).toBe(transform);
        });

        /**
         * The base Component.awake() must still run: it sets the idempotency
         * flag the GameObject lifecycle relies on. This pins the normalised
         * super call so nobody "simplifies" it away.
         */
        it('should run the base lifecycle on awake', async () => {
            meshFactory.mockResolvedValue(makeMesh());

            await component.awake();

            expect(component._awakeCalled).toBe(true);
        });

        /**
         * A factory resolving to null means "no visual". That is a degraded but
         * acceptable GameObject, so awake must resolve and warn rather than
         * throw and take the rest of the stage down with it.
         */
        it('should warn and leave the transform untouched when the factory returns null', async () => {
            meshFactory.mockResolvedValue(null);
            const warn = vi.spyOn(Logger, 'warn').mockImplementation(() => undefined);

            await expect(component.awake()).resolves.toBeUndefined();

            expect(warn).toHaveBeenCalledTimes(1);
            expect(warn).toHaveBeenCalledWith(expect.stringContaining('TestGameObject'));
        });
    });

    describe('destroy', () => {
        /**
         * A visual that is not disposed keeps its GPU resources alive for the
         * lifetime of the scene.
         */
        it('should dispose the created mesh', async () => {
            const mesh = makeMesh();
            meshFactory.mockResolvedValue(mesh);
            await component.awake();

            await component.destroy();

            expect(mesh.dispose).toHaveBeenCalledTimes(1);
        });

        /**
         * Destroy can be reached from several paths (GameObject.destroy, stage
         * teardown, a stage transition). Disposing twice must not double-free
         * the mesh, so the reference is cleared after the first pass.
         */
        it('should not dispose twice when destroyed repeatedly', async () => {
            const mesh = makeMesh();
            meshFactory.mockResolvedValue(mesh);
            await component.awake();

            await component.destroy();
            await component.destroy();

            expect(mesh.dispose).toHaveBeenCalledTimes(1);
        });

        /**
         * A component whose factory produced no visual has nothing to tear
         * down; destroy must still resolve so the GameObject lifecycle can
         * finish.
         */
        it('should destroy cleanly when no mesh was created', async () => {
            meshFactory.mockResolvedValue(null);
            vi.spyOn(Logger, 'warn').mockImplementation(() => undefined);
            await component.awake();

            await expect(component.destroy()).resolves.toBeUndefined();
        });
    });
});
