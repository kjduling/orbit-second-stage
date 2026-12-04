import { describe, expect, it, vi } from 'vitest';
import { BuiltInLoaderRegistrar } from '../src/loading/BuiltInLoaderRegistrar.js';

/**
 * The defect this guards: registering Babylon's built-in loaders ran inside
 * GameStage.awake(), so every stage re-ran a global side effect. The registrar
 * now owns the "once" guarantee, however many times it is asked to run.
 */
describe('BuiltInLoaderRegistrar', () => {
    it('does not run the callback until it is asked to', () => {
        const register = vi.fn();

        new BuiltInLoaderRegistrar(register);

        expect(register).not.toHaveBeenCalled();
    });

    it('runs the injected callback exactly once across repeated calls', () => {
        const register = vi.fn();
        const registrar = new BuiltInLoaderRegistrar(register);

        registrar.registerOnce();
        registrar.registerOnce();
        registrar.registerOnce();

        expect(register).toHaveBeenCalledTimes(1);
    });

    it('runs the callback it was given', () => {
        const calls: string[] = [];
        const registrar = new BuiltInLoaderRegistrar(() => calls.push('registered'));

        registrar.registerOnce();

        expect(calls).toEqual(['registered']);
    });
});
