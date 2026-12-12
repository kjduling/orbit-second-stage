import { describe, it, expect, vi } from 'vitest';
import type {
  RelayWsServer,
  RelayWsSocket,
  SdrBackend,
  SdrBackendEvents,
} from '../../src/network/RelayServer';
import {
  TransportKind,
  RelayErrorCode,
  RelayError,
  UnavailableSdrBackend,
  SteamSdrTransport,
  WebSocketTransport,
  RelayServer,
  DEFAULT_RELAY_PORT,
} from '../../src/network/RelayServer';

/** Let fire-and-forget routing promises settle before asserting. */
const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

const bytes = (...values: number[]): Uint8Array => Uint8Array.from(values);

// ---------------------------------------------------------------------------
// Fakes
// ---------------------------------------------------------------------------

class FakeSdrBackend implements SdrBackend {
  available = true;
  unavailableReason?: string;
  listenCalls = 0;
  closeCalls = 0;
  readonly sent: Array<{ peerId: string; data: Uint8Array }> = [];
  events: SdrBackendEvents = {};

  constructor(overrides: Partial<Pick<SdrBackend, 'available' | 'unavailableReason'>> = {}) {
    this.available = overrides.available ?? true;
    this.unavailableReason = overrides.unavailableReason;
  }

  setEvents(events: SdrBackendEvents): void {
    this.events = events;
  }

  async listen(): Promise<void> {
    this.listenCalls += 1;
  }

  async close(): Promise<void> {
    this.closeCalls += 1;
  }

  async send(peerId: string, data: Uint8Array): Promise<boolean> {
    this.sent.push({ peerId, data });
    return true;
  }

  // Test hooks — simulate the backend pushing events.
  emitDatagram(peerId: string, data: Uint8Array): void {
    this.events.onDatagram?.(peerId, data);
  }

  emitPeerConnected(peerId: string): void {
    this.events.onPeerConnected?.(peerId);
  }

  emitPeerDisconnected(peerId: string): void {
    this.events.onPeerDisconnected?.(peerId);
  }
}

class FakeSocket implements RelayWsSocket {
  readonly sent: Uint8Array[] = [];
  closed = false;
  peerId?: string;
  remoteAddress?: string;
  private messageHandler?: (data: Uint8Array) => void;
  private closeHandler?: () => void;

  constructor(overrides: Partial<RelayWsSocket> = {}) {
    this.peerId = overrides.peerId;
    this.remoteAddress = overrides.remoteAddress;
  }

  send(data: Uint8Array): void {
    this.sent.push(data);
  }

  close(): void {
    this.closed = true;
  }

  setMessageHandler(handler: (data: Uint8Array) => void): void {
    this.messageHandler = handler;
  }

  setCloseHandler(handler: () => void): void {
    this.closeHandler = handler;
  }

  // Test hooks — simulate client activity.
  receive(data: Uint8Array): void {
    this.messageHandler?.(data);
  }

  disconnect(): void {
    this.closeHandler?.();
  }
}

class FakeWsServer implements RelayWsServer {
  closeCalls = 0;
  connectionHandler?: (socket: RelayWsSocket) => void;
  readonly sockets: FakeSocket[] = [];

  setConnectionHandler(handler: (socket: RelayWsSocket) => void): void {
    this.connectionHandler = handler;
  }

  async close(): Promise<void> {
    this.closeCalls += 1;
  }

  // Test hook — simulate a client connecting.
  connect(overrides: Partial<RelayWsSocket> = {}): FakeSocket {
    const socket = new FakeSocket(overrides);
    this.sockets.push(socket);
    this.connectionHandler?.(socket);
    return socket;
  }
}

const makeWsTransport = (): { transport: WebSocketTransport; server: FakeWsServer } => {
  // The fake server exists up front so tests can destructure it immediately;
  // the factory still hands it out when the transport starts.
  const server = new FakeWsServer();
  const transport = new WebSocketTransport({
    createServer: async () => server,
  });
  return { transport, server };
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('UnavailableSdrBackend', () => {
  it('reports unavailable with an explanatory reason', () => {
    const backend = new UnavailableSdrBackend();
    expect(backend.available).toBe(false);
    expect(backend.unavailableReason).toContain('Phase 10.11');
  });

  it('rejects listen() with a typed SdrUnavailable error', async () => {
    const backend = new UnavailableSdrBackend();
    await expect(backend.listen()).rejects.toThrow(RelayError);
    await expect(backend.listen()).rejects.toMatchObject({ code: RelayErrorCode.SdrUnavailable });
  });

  it('send returns false and close/setEvents are harmless no-ops', async () => {
    const backend = new UnavailableSdrBackend();
    expect(await backend.send('peer', bytes(1))).toBe(false);
    await expect(backend.close()).resolves.toBeUndefined();
    expect(() => backend.setEvents({})).not.toThrow();
  });

  it('accepts a custom unavailable reason', () => {
    const backend = new UnavailableSdrBackend('custom reason');
    expect(backend.unavailableReason).toBe('custom reason');
  });
});

describe('SteamSdrTransport', () => {
  it('defaults to the unavailable backend and fails start() loudly', async () => {
    const transport = new SteamSdrTransport();
    expect(transport.kind).toBe(TransportKind.SteamSdr);
    await expect(transport.start()).rejects.toMatchObject({ code: RelayErrorCode.SdrUnavailable });
    expect(transport.isRunning).toBe(false);
  });

  it('starts with an available backend and listens once', async () => {
    const backend = new FakeSdrBackend();
    const transport = new SteamSdrTransport(backend);
    await transport.start();
    expect(transport.isRunning).toBe(true);
    expect(backend.listenCalls).toBe(1);

    // A second start() is a no-op while running.
    await transport.start();
    expect(backend.listenCalls).toBe(1);
  });

  it('forwards backend events to the installed callbacks', async () => {
    const backend = new FakeSdrBackend();
    const transport = new SteamSdrTransport(backend);
    const onMessage = vi.fn();
    const onPeerConnected = vi.fn();
    const onPeerDisconnected = vi.fn();
    transport.setEvents({ onMessage, onPeerConnected, onPeerDisconnected });

    await transport.start();
    backend.emitDatagram('p1', bytes(9));
    backend.emitPeerConnected('p2');
    backend.emitPeerDisconnected('p2');

    expect(onMessage).toHaveBeenCalledWith('p1', bytes(9));
    expect(onPeerConnected).toHaveBeenCalledWith('p2');
    expect(onPeerDisconnected).toHaveBeenCalledWith('p2');
  });

  it('delegates send() to the backend only while running', async () => {
    const backend = new FakeSdrBackend();
    const transport = new SteamSdrTransport(backend);

    // Not running yet: send is refused without touching the backend.
    expect(await transport.send('p1', bytes(1))).toBe(false);
    expect(backend.sent).toHaveLength(0);

    await transport.start();
    expect(await transport.send('p1', bytes(2))).toBe(true);
    expect(backend.sent).toEqual([{ peerId: 'p1', data: bytes(2) }]);
  });

  it('stop() closes the backend once and is idempotent', async () => {
    const backend = new FakeSdrBackend();
    const transport = new SteamSdrTransport(backend);
    await transport.start();

    await transport.stop();
    expect(transport.isRunning).toBe(false);
    expect(backend.closeCalls).toBe(1);

    await transport.stop();
    expect(backend.closeCalls).toBe(1);
  });

  it('surfaces a custom unavailable reason from the backend', async () => {
    const backend = new FakeSdrBackend({ available: false, unavailableReason: 'no GSLT token' });
    const transport = new SteamSdrTransport(backend);
    await expect(transport.start()).rejects.toThrow(/no GSLT token/);
  });
});

describe('WebSocketTransport', () => {
  it('starts the injected server with default host and port 2061', async () => {
    const factoryArgs: Array<{ host: string; port: number }> = [];
    const transport = new WebSocketTransport({
      createServer: async (options) => {
        factoryArgs.push(options);
        return new FakeWsServer();
      },
    });

    await transport.start();
    expect(transport.kind).toBe(TransportKind.WebSocket);
    expect(transport.isRunning).toBe(true);
    expect(factoryArgs).toEqual([{ host: '0.0.0.0', port: DEFAULT_RELAY_PORT }]);
    expect(DEFAULT_RELAY_PORT).toBe(2061);
  });

  it('passes custom host/port through to the factory', async () => {
    const factoryArgs: Array<{ host: string; port: number }> = [];
    const transport = new WebSocketTransport({
      createServer: async (options) => {
        factoryArgs.push(options);
        return new FakeWsServer();
      },
      host: '127.0.0.1',
      port: 3000,
    });

    await transport.start();
    expect(factoryArgs).toEqual([{ host: '127.0.0.1', port: 3000 }]);
  });

  it('prefers an explicit peerId from the accept layer', async () => {
    const { transport, server } = makeWsTransport();
    const onPeerConnected = vi.fn();
    transport.setEvents({ onPeerConnected });

    await transport.start();
    server.connect({ peerId: 'steam-openid-verified' });

    expect(onPeerConnected).toHaveBeenCalledWith('steam-openid-verified');
  });

  it('falls back to remoteAddress, then sequential placeholder ids', async () => {
    const { transport, server } = makeWsTransport();
    const connected: string[] = [];
    transport.setEvents({ onPeerConnected: (peerId) => connected.push(peerId) });

    await transport.start();
    server.connect({ remoteAddress: '10.0.0.5:4431' });
    server.connect();
    server.connect();

    expect(connected).toEqual(['10.0.0.5:4431', 'ws-peer-1', 'ws-peer-2']);
  });

  it('routes inbound frames to onMessage with the assigned peer id', async () => {
    const { transport, server } = makeWsTransport();
    const onMessage = vi.fn();
    transport.setEvents({ onMessage });

    await transport.start();
    const socket = server.connect({ peerId: 'alice' });
    socket.receive(bytes(1, 2, 3));

    expect(onMessage).toHaveBeenCalledWith('alice', bytes(1, 2, 3));
  });

  it('unregisters the peer on disconnect and refuses sends afterwards', async () => {
    const { transport, server } = makeWsTransport();
    const onPeerDisconnected = vi.fn();
    transport.setEvents({ onPeerDisconnected });

    await transport.start();
    const socket = server.connect({ peerId: 'alice' });
    expect(await transport.send('alice', bytes(7))).toBe(true);

    socket.disconnect();
    expect(onPeerDisconnected).toHaveBeenCalledWith('alice');
    expect(await transport.send('alice', bytes(8))).toBe(false);
  });

  it('ignores close events from stale (replaced) sockets', async () => {
    const { transport, server } = makeWsTransport();
    const onPeerDisconnected = vi.fn();
    transport.setEvents({ onPeerDisconnected });

    await transport.start();
    const first = server.connect({ peerId: 'alice' });
    // A second socket reuses the id (e.g. reconnect before auth cleanup).
    server.connect({ peerId: 'alice' });

    first.disconnect();
    expect(onPeerDisconnected).not.toHaveBeenCalled();
    // The replacement socket still works.
    expect(await transport.send('alice', bytes(1))).toBe(true);
  });

  it('send() delivers to the right socket and returns false for unknown peers', async () => {
    const { transport, server } = makeWsTransport();
    await transport.start();
    const alice = server.connect({ peerId: 'alice' });
    const bob = server.connect({ peerId: 'bob' });

    expect(await transport.send('bob', bytes(5))).toBe(true);
    expect(bob.sent).toEqual([bytes(5)]);
    expect(alice.sent).toHaveLength(0);
    expect(await transport.send('nobody', bytes(6))).toBe(false);
  });

  it('stop() closes every socket and the server, then is idempotent', async () => {
    const { transport, server } = makeWsTransport();
    await transport.start();
    const alice = server.connect({ peerId: 'alice' });
    server.connect({ peerId: 'bob' });

    await transport.stop();
    expect(transport.isRunning).toBe(false);
    expect(alice.closed).toBe(true);
    expect(server.closeCalls).toBe(1);

    await transport.stop();
    expect(server.closeCalls).toBe(1);
  });

  it('start() twice does not create a second server', async () => {
    let created = 0;
    const transport = new WebSocketTransport({
      createServer: async () => {
        created += 1;
        return new FakeWsServer();
      },
    });

    await transport.start();
    await transport.start();
    expect(created).toBe(1);
  });
});

describe('RelayServer registration', () => {
  it('registers constructor transports and rejects duplicate kinds', () => {
    const wsA = new WebSocketTransport({ createServer: async () => new FakeWsServer() });
    const wsB = new WebSocketTransport({ createServer: async () => new FakeWsServer() });
    const relay = new RelayServer({ transports: [wsA] });

    expect(() => relay.addTransport(wsB)).toThrow(RelayError);
    expect(() => relay.addTransport(wsB)).toThrow(/already registered/);
  });

  it('tracks peers across transports via transport events', async () => {
    const sdrBackend = new FakeSdrBackend();
    const sdr = new SteamSdrTransport(sdrBackend);
    const { transport: ws, server } = makeWsTransport();
    const relay = new RelayServer({ transports: [sdr, ws] });

    await relay.start();
    sdrBackend.emitPeerConnected('native-1');
    server.connect({ peerId: 'browser-1' });

    expect(relay.listPeers()).toEqual([
      { peerId: 'native-1', transport: TransportKind.SteamSdr },
      { peerId: 'browser-1', transport: TransportKind.WebSocket },
    ]);

    sdrBackend.emitPeerDisconnected('native-1');
    server.sockets[0].disconnect();
    expect(relay.listPeers()).toEqual([]);
  });
});

describe('RelayServer lifecycle', () => {
  it('starts every transport and stops them all again', async () => {
    const sdrBackend = new FakeSdrBackend();
    const sdr = new SteamSdrTransport(sdrBackend);
    const { transport: ws, server } = makeWsTransport();
    const relay = new RelayServer({ transports: [sdr, ws] });

    await relay.start();
    expect(relay.isRunning).toBe(true);
    expect(sdrBackend.listenCalls).toBe(1);
    expect(server.closeCalls).toBe(0);

    await relay.stop();
    expect(relay.isRunning).toBe(false);
    expect(sdrBackend.closeCalls).toBe(1);
    expect(server.closeCalls).toBe(1);

    // stop() when not running is a no-op.
    await relay.stop();
    expect(sdrBackend.closeCalls).toBe(1);
  });

  it('rolls back started transports when one leg fails to start', async () => {
    const sdr = new SteamSdrTransport(); // default: unavailable backend
    const { transport: ws, server } = makeWsTransport();
    const relay = new RelayServer({ transports: [ws, sdr] });

    await expect(relay.start()).rejects.toMatchObject({ code: RelayErrorCode.SdrUnavailable });
    expect(relay.isRunning).toBe(false);
    // The WebSocket leg that did start gets stopped again.
    expect(server.closeCalls).toBe(1);
  });

  it('start() twice is a no-op', async () => {
    const sdrBackend = new FakeSdrBackend();
    const relay = new RelayServer({ transports: [new SteamSdrTransport(sdrBackend)] });

    await relay.start();
    await relay.start();
    expect(sdrBackend.listenCalls).toBe(1);
  });
});

describe('RelayServer routing', () => {
  /** Relay with one WS peer (alice) and one SDR peer (bob), both connected. */
  const makeDualRelay = async (): Promise<{
    relay: RelayServer;
    alice: FakeSocket;
    sdrBackend: FakeSdrBackend;
  }> => {
    const sdrBackend = new FakeSdrBackend();
    const sdr = new SteamSdrTransport(sdrBackend);
    const { transport: ws, server } = makeWsTransport();
    const relay = new RelayServer({ transports: [sdr, ws] });
    await relay.start();

    const alice = server.connect({ peerId: 'alice' });
    sdrBackend.emitPeerConnected('bob');
    return { relay, alice, sdrBackend };
  };

  it('broadcasts an inbound message to peers on the other transport, never echoing to the sender', async () => {
    const { alice, sdrBackend } = await makeDualRelay();

    alice.receive(bytes(0x56, 1));
    await flush();

    // Bob (SDR) receives it; Alice does not get an echo.
    expect(sdrBackend.sent).toEqual([{ peerId: 'bob', data: bytes(0x56, 1) }]);
    expect(alice.sent).toHaveLength(0);
  });

  it('invokes onRoutedMessage with the wrapped envelope after fan-out', async () => {
    const sdrBackend = new FakeSdrBackend();
    const sdr = new SteamSdrTransport(sdrBackend);
    const { transport: ws, server } = makeWsTransport();
    const onRoutedMessage = vi.fn();
    const relay = new RelayServer({ transports: [sdr, ws], onRoutedMessage });
    await relay.start();

    const alice = server.connect({ peerId: 'alice' });
    sdrBackend.emitPeerConnected('bob');
    alice.receive(bytes(42));
    await flush();

    expect(onRoutedMessage).toHaveBeenCalledWith({
      from: 'alice',
      to: null,
      via: TransportKind.WebSocket,
      data: bytes(42),
    });
  });

  it('excludes the sender only on its own transport (same id elsewhere still gets it)', async () => {
    const { alice, sdrBackend } = await makeDualRelay();
    // 'alice' also connected over SDR — the WS echo exclusion must not drop her.
    sdrBackend.emitPeerConnected('alice');

    alice.receive(bytes(7));
    await flush();

    const recipients = sdrBackend.sent.map((entry) => entry.peerId);
    expect(recipients).toContain('bob');
    expect(recipients).toContain('alice');
  });

  it("routes targeted envelopes via sendTo on the peer's transport", async () => {
    const { relay, alice, sdrBackend } = await makeDualRelay();

    const delivered = await relay.route({
      from: 'server',
      to: 'bob',
      via: null,
      data: bytes(3),
    });
    expect(delivered).toBe(true);
    expect(sdrBackend.sent).toEqual([{ peerId: 'bob', data: bytes(3) }]);
    expect(alice.sent).toHaveLength(0);

    const missing = await relay.route({ from: 'server', to: 'ghost', via: null, data: bytes(4) });
    expect(missing).toBe(false);
  });

  it('sendTo reaches the peer on either transport', async () => {
    const { relay, alice, sdrBackend } = await makeDualRelay();

    expect(await relay.sendTo('alice', bytes(1))).toBe(true);
    expect(alice.sent).toEqual([bytes(1)]);

    expect(await relay.sendTo('bob', bytes(2))).toBe(true);
    expect(sdrBackend.sent).toEqual([{ peerId: 'bob', data: bytes(2) }]);

    expect(await relay.sendTo('ghost', bytes(3))).toBe(false);
  });

  it('broadcast delivers to every peer and reports when nobody is connected', async () => {
    const { relay, alice, sdrBackend } = await makeDualRelay();

    expect(await relay.broadcast(bytes(9))).toBe(true);
    expect(alice.sent).toEqual([bytes(9)]);
    expect(sdrBackend.sent).toEqual([{ peerId: 'bob', data: bytes(9) }]);

    const empty = new RelayServer({ transports: [new SteamSdrTransport(new FakeSdrBackend())] });
    await empty.start();
    expect(await empty.broadcast(bytes(1))).toBe(false);
    expect(await empty.route({ from: 'x', to: null, via: null, data: bytes(2) })).toBe(false);
    await empty.stop();
  });
});
