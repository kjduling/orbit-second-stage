import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Test doubles for the two boundaries `Bootstrap.ts` reaches across: the `Main`
 * class it constructs and boots, and the Logger it reports failures to. Both are
 * replaced at the module boundary so importing Bootstrap never pulls the real
 * Babylon engine into the test. Declared with vi.hoisted because vi.mock
 * factories are lifted above the imports they stand in for.
 */
const { mainInitialize, loggerError } = vi.hoisted(() => ({
  mainInitialize: vi.fn<() => Promise<void>>(),
  loggerError: vi.fn(),
}));

vi.mock('../src/Main', () => ({
  Main: class {
    public initialize = mainInitialize;
  },
}));

vi.mock('@orbit-second-stage/logger', () => ({
  Logger: { error: loggerError },
}));

/**
 * `Bootstrap.ts` boots the game as a module side effect — `bootstrap()` runs on
 * import — so each test resets the module registry and re-imports it with a
 * different `Main.initialize` behaviour. The three outcomes mirror the three
 * paths through `bootstrap()`: a clean boot, an async rejection that must render
 * the last-resort error panel, and a synchronous throw that must only be logged.
 */
describe('Bootstrap', () => {
  beforeEach(() => {
    vi.resetModules();
    document.body.innerHTML = '';
    mainInitialize.mockReset();
    loggerError.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('boots the game without touching the DOM on success', async () => {
    mainInitialize.mockResolvedValue(undefined);

    await import('../src/Bootstrap');
    // Let the .catch() registration and any pending microtasks settle.
    await vi.waitFor(() => expect(mainInitialize).toHaveBeenCalledOnce());

    expect(loggerError).not.toHaveBeenCalled();
    expect(document.body.querySelector('div')).toBeNull();
  });

  it('shows the startup failure panel when initialization rejects', async () => {
    const failure = new Error('engine exploded');
    mainInitialize.mockRejectedValue(failure);

    await import('../src/Bootstrap');

    await vi.waitFor(() =>
      expect(loggerError).toHaveBeenCalledWith(
        'Unhandled error during game initialization',
        failure,
      ),
    );

    // The last-resort panel is appended to the body.
    const panel = document.body.querySelector('div');
    expect(panel).not.toBeNull();
    expect(panel!.textContent).toContain('Game Failed to Start');
    expect(panel!.textContent).toContain('A critical error occurred during initialization.');
  });

  it('logs a synchronous initialization error without showing the panel', async () => {
    const failure = new Error('sync boom');
    mainInitialize.mockImplementation(() => {
      throw failure;
    });

    await import('../src/Bootstrap');
    // The sync catch runs during import; give any stray microtasks a turn.
    await Promise.resolve();

    expect(loggerError).toHaveBeenCalledWith(
      'Synchronous error during game initialization',
      failure,
    );
    expect(document.body.querySelector('div')).toBeNull();
  });
});
