import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Test doubles for every boundary `app-dev.mjs` reaches across: the Vite dev
 * server, esbuild's watch contexts, the spawned Electron child and the build
 * targets module. The script is pure side effect - it starts servers and spawns
 * processes on import - so each test resets the module registry and re-imports
 * it against these doubles. Declared with vi.hoisted because vi.mock factories
 * are lifted above the imports they stand in for.
 */
const { spawn, children, createServer, viteServer, viteClose, context, watch } = vi.hoisted(() => {
  /** One fresh fake child per spawn, so stale-close tracking is observable. */
  interface FakeChild {
    on: ReturnType<typeof vi.fn>;
    kill: ReturnType<typeof vi.fn>;
  }
  const children: FakeChild[] = [];
  const spawn = vi.fn((): FakeChild => {
    const child: FakeChild = { on: vi.fn(), kill: vi.fn() };
    children.push(child);
    return child;
  });
  const viteClose = vi.fn(async () => {});
  const viteServer = {
    listen: vi.fn(async () => {}),
    close: viteClose,
    resolvedUrls: { local: ['http://localhost:5173/'] },
  };
  const createServer = vi.fn(() => viteServer);
  const watch = vi.fn(async () => ({}));
  const context = vi.fn(async (_options: unknown) => ({ watch }));
  return { spawn, children, createServer, viteServer, viteClose, context, watch };
});

/** The relaunch plugin's onEnd hook shape the test drives directly. */
interface RebuildResult {
  errors: unknown[];
}
type OnEndHook = (result: RebuildResult) => void;
interface RelaunchPlugin {
  setup: (build: { onEnd: (callback: OnEndHook) => void }) => void;
}

vi.mock('node:child_process', () => ({ spawn }));
vi.mock('vite', () => ({ createServer }));
vi.mock('esbuild', () => ({ context }));
vi.mock('electron', () => ({ default: '/fake/electron' }));
// The script imports './electron-build.mjs'; mocking it by the test-relative
// path resolves to the same module id.
vi.mock('../scripts/electron-build.mjs', () => ({
  appBuildTargets: () => [{ name: 'main' }, { name: 'preload' }],
  root: '/fake/root',
}));

describe('app-dev.mjs', () => {
  /** Rebuild-completion callbacks registered by the relaunch plugin, per bundle. */
  let buildEnds: OnEndHook[] = [];
  /** Process handlers the script registered, removed again after each test. */
  const registeredHandlers: Array<[string, (...args: unknown[]) => void]> = [];

  beforeEach(() => {
    vi.resetModules();
    children.length = 0;
    buildEnds = [];
    spawn.mockClear();
    createServer.mockClear();
    context.mockClear();
    watch.mockClear();
    viteClose.mockClear();
    viteServer.listen.mockClear();
  });

  afterEach(() => {
    // The script registers process handlers on every import; drop the ones it
    // added so they cannot fire against later tests or at worker shutdown.
    for (const [signal, fn] of registeredHandlers) {
      process.off(signal, fn as (...args: unknown[]) => void);
    }
    registeredHandlers.length = 0;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Imports the script afresh and captures its process handlers. */
  const loadScript = async (): Promise<void> => {
    const onSpy = vi.spyOn(process, 'on');
    await import('../scripts/app-dev.mjs');
    for (const [signal, fn] of onSpy.mock.calls) {
      if (signal === 'exit' || signal === 'SIGINT' || signal === 'SIGTERM') {
        registeredHandlers.push([signal, fn as (...args: unknown[]) => void]);
      }
    }
    onSpy.mockRestore();
  };

  /** Wires each bundle's relaunch plugin to record its onEnd callback. */
  const armRebuildHooks = (): void => {
    for (const [options] of context.mock.calls) {
      const { plugins } = options as { plugins: RelaunchPlugin[] };
      for (const plugin of plugins) {
        plugin.setup({
          onEnd: (callback) => {
            buildEnds.push(callback);
          },
        });
      }
    }
  };

  /** Fires every recorded rebuild-completion hook. */
  const fireRebuild = (errors: unknown[] = []): void => {
    expect(buildEnds.length).toBeGreaterThan(0);
    buildEnds.forEach((hook) => hook({ errors }));
  };

  it('starts the Vite dev server and watches both Electron bundles', async () => {
    await loadScript();

    expect(createServer).toHaveBeenCalledWith({ root: '/fake/root' });
    expect(viteServer.listen).toHaveBeenCalledOnce();
    // Both bundles get their own watch context.
    expect(context).toHaveBeenCalledTimes(2);
    expect(watch).toHaveBeenCalledTimes(2);
    // The script forces plain-HTTP serving for Electron's Chromium.
    expect(process.env.ELECTRON_DEV).toBe('1');
  });

  it('coalesces a burst of successful rebuilds into a single Electron relaunch', async () => {
    await loadScript();
    armRebuildHooks();
    vi.useFakeTimers();

    // Both bundles report success back to back - one restart, not two.
    fireRebuild();
    expect(spawn).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);

    expect(spawn).toHaveBeenCalledOnce();
    expect(spawn).toHaveBeenCalledWith('/fake/electron', ['.'], {
      cwd: '/fake/root',
      stdio: 'inherit',
      env: expect.objectContaining({ VITE_DEV_SERVER_URL: 'http://localhost:5173/' }),
    });
  });

  it('keeps the last good bundle on screen when a rebuild fails', async () => {
    await loadScript();
    armRebuildHooks();
    vi.useFakeTimers();

    fireRebuild([new Error('syntax error')]);
    vi.advanceTimersByTime(500);

    expect(spawn).not.toHaveBeenCalled();
  });

  it('kills the tracked child before relaunching on a later rebuild', async () => {
    await loadScript();
    armRebuildHooks();
    vi.useFakeTimers();

    fireRebuild();
    vi.advanceTimersByTime(100);
    const first = children[0];
    expect(spawn).toHaveBeenCalledOnce();

    // A second successful rebuild tears the first child down and spawns again.
    fireRebuild();
    vi.advanceTimersByTime(100);

    expect(first.kill).toHaveBeenCalledOnce();
    expect(spawn).toHaveBeenCalledTimes(2);
  });

  it('ignores a close event from a child that was already replaced', async () => {
    await loadScript();
    armRebuildHooks();
    vi.useFakeTimers();

    // First launch, then a relaunch: the first child's "close" can land late.
    fireRebuild();
    vi.advanceTimersByTime(100);
    const [first] = children;
    const [, closeFirst] = first.on.mock.calls.find(([event]) => event === 'close')!;

    fireRebuild();
    vi.advanceTimersByTime(100);
    const second = children[1];

    // The stale close must not clear the handle for the current child...
    closeFirst();

    // ...so the next relaunch still kills the tracked (second) child.
    fireRebuild();
    vi.advanceTimersByTime(100);
    expect(second.kill).toHaveBeenCalledOnce();
    expect(spawn).toHaveBeenCalledTimes(3);
  });

  it('shuts Electron down, closes Vite and exits on SIGINT', async () => {
    await loadScript();
    armRebuildHooks();
    vi.useFakeTimers();
    fireRebuild();
    vi.advanceTimersByTime(100);
    const [child] = children;

    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
    const [, sigintHandler] = registeredHandlers.find(([signal]) => signal === 'SIGINT')!;

    await sigintHandler();

    expect(child.kill).toHaveBeenCalledOnce();
    expect(viteClose).toHaveBeenCalledOnce();
    expect(exitSpy).toHaveBeenCalledWith(0);
  });

  it('kills a still-running Electron on process exit', async () => {
    await loadScript();
    armRebuildHooks();
    vi.useFakeTimers();
    fireRebuild();
    vi.advanceTimersByTime(100);
    const [child] = children;

    const [, exitHandler] = registeredHandlers.find(([signal]) => signal === 'exit')!;

    exitHandler();

    expect(child.kill).toHaveBeenCalledOnce();
  });
});
