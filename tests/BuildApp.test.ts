import { describe, expect, it, vi } from 'vitest';

/**
 * `build-app.mjs` is a one-shot side-effect script: it kicks off the main and
 * preload esbuild bundles together on import. The build function and the build
 * targets are replaced at the module boundary so importing it never writes to
 * dist-electron/ during tests.
 */
const { build, targets } = vi.hoisted(() => ({
  build: vi.fn(async (_options: unknown) => ({})),
  targets: [{ name: 'main' }, { name: 'preload' }],
}));

vi.mock('esbuild', () => ({ build }));
// The script imports './electron-build.mjs'; mocking it by the test-relative
// path resolves to the same module id.
vi.mock('../scripts/electron-build.mjs', () => ({
  appBuildTargets: () => targets,
  root: '/fake/root',
}));

describe('build-app.mjs', () => {
  it('kicks off both Electron bundles together on import', async () => {
    vi.resetModules();
    build.mockClear();

    await import('../scripts/build-app.mjs');

    expect(build).toHaveBeenCalledTimes(2);
    expect(build.mock.calls.map(([options]) => options)).toEqual(targets);
  });
});
