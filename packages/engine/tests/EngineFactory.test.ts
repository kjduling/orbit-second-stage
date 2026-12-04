import { describe, expect, it, vi } from 'vitest';
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine.js';
import { EngineFactory } from '../src/engines/EngineFactory.js';
import type { EngineCandidate } from '../src/engines/EngineCandidate.js';

/**
 * Builds an engine sentinel. The factory only ever hands the result back, so a
 * real engine is not needed to observe which candidate won.
 */
const engineFor = (id: string): AbstractEngine => ({ id }) as unknown as AbstractEngine;

/**
 * Builds a candidate stub whose `create` is always a spy, so tests can assert
 * whether a given engine was reached. Defaults make it supported and
 * constructible; individual tests override just the behaviour under test.
 */
const candidate = (input: {
    name: string;
    isSupported?: EngineCandidate['isSupported'];
    create?: EngineCandidate['create'];
}): EngineCandidate => ({
    name: input.name,
    isSupported: input.isSupported ?? (() => true),
    create: vi.fn(input.create ?? (() => engineFor(input.name))),
});

/**
 * The factory owns the fallback policy that the app used to hand-roll: try the
 * preferred engine, and only build the next one when that fails or is
 * unsupported. These tests pin each branch of that policy, including the
 * previously-dead fallback.
 */
describe('EngineFactory', () => {
    it('returns the first supported candidate that creates an engine', async () => {
        const webgpu = engineFor('webgpu');
        const first = candidate({ name: 'WebGPU', create: () => webgpu });
        const second = candidate({ name: 'WebGL' });
        const canvas = {} as HTMLCanvasElement;

        await expect(new EngineFactory([first, second]).create(canvas)).resolves.toBe(webgpu);
        expect(first.create).toHaveBeenCalledWith(canvas);
        expect(second.create).not.toHaveBeenCalled();
    });

    it('awaits an asynchronous support probe before choosing', async () => {
        const webgpu = engineFor('webgpu');
        const asyncCandidate = candidate({
            name: 'WebGPU',
            isSupported: async () => true,
            create: () => webgpu,
        });

        await expect(new EngineFactory([asyncCandidate]).create({} as HTMLCanvasElement)).resolves.toBe(webgpu);
    });

    it('skips an unsupported candidate and uses the next', async () => {
        const webgl = engineFor('webgl');
        const unsupported = candidate({ name: 'WebGPU', isSupported: () => false });
        const fallback = candidate({ name: 'WebGL', create: () => webgl });

        await expect(new EngineFactory([unsupported, fallback]).create({} as HTMLCanvasElement)).resolves.toBe(webgl);
        expect(unsupported.create).not.toHaveBeenCalled();
        expect(fallback.create).toHaveBeenCalledTimes(1);
    });

    it('falls through to the next candidate when create rejects', async () => {
        const webgl = engineFor('webgl');
        const failing = candidate({
            name: 'WebGPU',
            create: () => {
                throw new Error('adapter request rejected');
            },
        });
        const fallback = candidate({ name: 'WebGL', create: () => webgl });

        await expect(new EngineFactory([failing, fallback]).create({} as HTMLCanvasElement)).resolves.toBe(webgl);
        expect(failing.create).toHaveBeenCalledTimes(1);
        expect(fallback.create).toHaveBeenCalledTimes(1);
    });

    it('throws when no candidate can create an engine', async () => {
        const factory = new EngineFactory([
            candidate({ name: 'WebGPU', isSupported: () => false }),
            candidate({
                name: 'WebGL',
                create: () => {
                    throw new Error('no WebGL context');
                },
            }),
        ]);

        await expect(factory.create({} as HTMLCanvasElement)).rejects.toThrow(
            'No engine candidate could create an engine',
        );
    });

    it('throws when given no candidates at all', async () => {
        await expect(new EngineFactory([]).create({} as HTMLCanvasElement)).rejects.toThrow(
            'No engine candidate could create an engine',
        );
    });
});
