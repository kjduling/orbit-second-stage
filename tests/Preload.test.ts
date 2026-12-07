import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The preload is the only bridge between the renderer and the main process, so
 * what it exposes is a security decision rather than a convenience. These tests
 * pin both the shape of the bridge and the deliberate absence of anything wider.
 */
const mocks = vi.hoisted(() => ({
  exposeInMainWorld: vi.fn(),
  invoke: vi.fn(),
  on: vi.fn(),
  removeListener: vi.fn(),
}));

vi.mock('electron', () => ({
  contextBridge: { exposeInMainWorld: mocks.exposeInMainWorld },
  ipcRenderer: {
    invoke: mocks.invoke,
    on: mocks.on,
    removeListener: mocks.removeListener,
  },
}));

/** Loose callable shape for asserting bridge behaviour without re-declaring SteamBridge. */
type BridgeMock = Record<string, (...args: unknown[]) => unknown>;

/** Loads the preload fresh and returns every payload it exposed, keyed by name. */
async function loadExposed(): Promise<Map<string, Record<string, unknown>>> {
  vi.resetModules();
  await import('../electron/preload');
  const exposed = new Map<string, Record<string, unknown>>();
  for (const call of mocks.exposeInMainWorld.mock.calls) {
    exposed.set(call[0] as string, call[1] as Record<string, unknown>);
  }
  return exposed;
}

describe('electron/preload', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('exposes exactly the electronInfo and steam keys', async () => {
    const exposed = await loadExposed();

    expect([...exposed.keys()].sort()).toEqual(['electronInfo', 'steam']);
    expect(mocks.exposeInMainWorld).toHaveBeenCalledTimes(2);
  });

  it('reports the platform and the Electron version', async () => {
    const exposed = await loadExposed();

    expect(exposed.get('electronInfo')).toEqual({
      platform: process.platform,
      electronVersion: process.versions.electron,
    });
  });

  it('exposes the full steam bridge surface as functions', async () => {
    const exposed = await loadExposed();
    const steam = exposed.get('steam') as Record<string, unknown>;

    expect(Object.keys(steam).sort()).toEqual([
      'findSessions',
      'getAuthTicket',
      'getStatus',
      'hostSession',
      'joinSession',
      'leaveSession',
      'onEvent',
      'sendToLobby',
    ]);
    for (const method of Object.values(steam)) {
      expect(typeof method).toBe('function');
    }
  });

  it('routes steam methods through the whitelisted ipc channels', async () => {
    const exposed = await loadExposed();
    const steam = exposed.get('steam') as unknown as BridgeMock;

    steam.getStatus();
    steam.hostSession({ serverName: 'smoke' });
    steam.findSessions(5);
    steam.joinSession('123');
    steam.leaveSession();
    steam.getAuthTicket();

    expect(mocks.invoke.mock.calls).toEqual([
      ['steam:status'],
      ['steam:host', { serverName: 'smoke' }],
      ['steam:find-sessions', 5],
      ['steam:join', '123'],
      ['steam:leave'],
      ['steam:auth-ticket'],
    ]);
  });

  it('normalizes sendToLobby payloads to plain number arrays', async () => {
    const exposed = await loadExposed();
    const steam = exposed.get('steam') as unknown as BridgeMock;

    // Uint8Array does not survive every contextBridge/structured-clone path
    // unchanged, so the bridge hands main a plain number array instead.
    steam.sendToLobby(new Uint8Array([1, 2, 3]));

    expect(mocks.invoke).toHaveBeenCalledWith('steam:send', [1, 2, 3]);
  });

  it('onEvent subscribes to the push channel and returns an unsubscribe', async () => {
    const exposed = await loadExposed();
    const steam = exposed.get('steam') as unknown as BridgeMock;
    const callback = vi.fn();

    const unsubscribe = steam.onEvent(callback) as () => void;

    expect(mocks.on).toHaveBeenCalledWith('steam:event', expect.any(Function));
    const [, listener] = mocks.on.mock.calls[0];
    const event = { type: 'error', message: 'boom' };
    (listener as (ipcEvent: unknown, evt: { type: string; message: string }) => void)({}, event);
    expect(callback).toHaveBeenCalledWith(event);

    unsubscribe();
    expect(mocks.removeListener).toHaveBeenCalledWith('steam:event', listener);
  });

  it('does not leak the ipcRenderer into the renderer', async () => {
    const exposed = await loadExposed();

    // Exposing ipcRenderer would let any page script call into main.
    for (const payload of exposed.values()) {
      expect(payload).not.toHaveProperty('ipcRenderer');
    }
    expect(Object.keys(exposed.get('electronInfo') as Record<string, unknown>).sort()).toEqual([
      'electronVersion',
      'platform',
    ]);
  });
});
