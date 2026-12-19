/**
 * Relay server scaffold (Phase 0.18).
 *
 * Pure TypeScript — no native imports — following the contract-first pattern
 * established by `SteamworksIntegration.ts` (Phase 0.19). The relay listens on
 * two transports at once:
 *
 * - **Steam SDR** for Electron/native clients (session-ticket auth), and
 * - **WebSocket** for browser clients (OpenID auth, Phase 0.20).
 *
 * Both legs sit behind small injection seams so the scaffold runs headless in
 * tests and can be wired to real backends later:
 *
 * - The SDR seam ({@link SdrBackend}) exists because `steamworks.js` (Phase
 *   0.19) is client-side only — it exposes no ISteamGameServer identity, so a
 *   headless Node relay cannot register with SDR/master servers through it
 *   (see the Phase 0.18 ticket comment). The default backend is
 *   {@link UnavailableSdrBackend}, which fails `start()` loudly until a real
 *   game-server binding lands (tracked by Phase 10.11).
 * - The WebSocket seam (`WsServerFactory`) keeps the `ws` package out of this
 *   module; production wiring arrives with the relay build in Phase 11.11.
 *
 * This file is scaffolding only: no sockets, no packet serialization (Phase
 * 10.2), no auth flows (Phases 0.19/0.20). It defines the transport
 * abstraction and unified cross-transport message routing.
 */

/** Identifies which listener a peer or message belongs to. */
export enum TransportKind {
  /** Steam Datagram Relay — Electron/native clients. */
  SteamSdr = 'steam-sdr',
  /** WebSocket — browser clients. */
  WebSocket = 'websocket',
}

/** Machine-readable failure codes for relay operations. */
export enum RelayErrorCode {
  /** The Steam SDR backend cannot obtain a game-server identity (headless Node). */
  SdrUnavailable = 'sdr-unavailable',
  /** A transport of this kind is already registered with the relay. */
  TransportAlreadyAdded = 'transport-already-added',
}

/** Error type carrying a machine-readable {@link RelayErrorCode}. */
export class RelayError extends Error {
  readonly code: RelayErrorCode;

  constructor(code: RelayErrorCode, message: string) {
    super(message);
    this.name = 'RelayError';
    this.code = code;
  }
}

/** A single message moving through the relay, tagged with its origin. */
export interface RelayEnvelope {
  /** Peer that sent the message; `'server'` when relay-originated. */
  from: string;
  /** Target peer id, or `null` to broadcast to every connected peer. */
  to: string | null;
  /** Transport the message arrived on; `null` for relay-originated messages. */
  via: TransportKind | null;
  /** Raw payload — serialization is Phase 10.2's job, not the relay's. */
  data: Uint8Array;
}

/** A connected peer as seen by the relay. */
export interface RelayPeerInfo {
  /** Stable peer id (identity policy is transport-specific — see WebSocketTransport's assignPeerId). */
  peerId: string;
  /** Transport the peer is connected on. */
  transport: TransportKind;
}

/** Callbacks a {@link RelayTransport} fires as its backend delivers events. */
export interface RelayTransportEvents {
  onMessage?: (peerId: string, data: Uint8Array) => void;
  onPeerConnected?: (peerId: string) => void;
  onPeerDisconnected?: (peerId: string) => void;
}

/** One listener of the relay: Steam SDR or WebSocket. */
export interface RelayTransport {
  readonly kind: TransportKind;
  readonly isRunning: boolean;
  /** Install event callbacks before start(). */
  setEvents(events: RelayTransportEvents): void;
  start(): Promise<void>;
  stop(): Promise<void>;
  /** Deliver a payload to one peer; false when the peer is unreachable. */
  send(peerId: string, data: Uint8Array): Promise<boolean>;
}

/** Events a Steam SDR backend pushes into its transport. */
export interface SdrBackendEvents {
  onDatagram?: (peerId: string, data: Uint8Array) => void;
  onPeerConnected?: (peerId: string) => void;
  onPeerDisconnected?: (peerId: string) => void;
}

/**
 * Injectable Steam SDR backend.
 *
 * `steamworks.js` (Phase 0.19) is client-side only: it exposes no
 * ISteamGameServer identity, so a headless Node relay cannot register with
 * SDR/master servers through it. A real binding — native SDK, a
 * steamworks-server-style library, or an SDR leg run inside a Steam client
 * process — plugs in here; tracked by Phase 10.11 (GSLT game-server identity).
 */
export interface SdrBackend {
  readonly available: boolean;
  /** Why the backend is unavailable (surfaced when start() rejects). */
  readonly unavailableReason?: string;
  /** The transport installs its event sink before calling listen(). */
  setEvents(events: SdrBackendEvents): void;
  listen(): Promise<void>;
  close(): Promise<void>;
  send(peerId: string, data: Uint8Array): Promise<boolean>;
}

/** Default backend: reports unavailable so scaffolding fails loudly, not silently. */
export class UnavailableSdrBackend implements SdrBackend {
  readonly available = false;
  readonly unavailableReason: string;

  constructor(
    reason = 'steamworks.js is client-side only — a headless relay needs a GSLT-backed game-server binding (Phase 10.11)',
  ) {
    this.unavailableReason = reason;
  }

  setEvents(_events: SdrBackendEvents): void {
    // No backend, no events.
  }

  async listen(): Promise<void> {
    throw new RelayError(
      RelayErrorCode.SdrUnavailable,
      `Steam SDR transport unavailable: ${this.unavailableReason}`,
    );
  }

  async close(): Promise<void> {
    // Nothing was ever listening.
  }

  async send(_peerId: string, _data: Uint8Array): Promise<boolean> {
    return false;
  }
}

/** RelayTransport adapter over an injected {@link SdrBackend}. */
export class SteamSdrTransport implements RelayTransport {
  readonly kind = TransportKind.SteamSdr;

  private readonly backend: SdrBackend;
  private events: RelayTransportEvents = {};
  private running = false;

  constructor(backend: SdrBackend = new UnavailableSdrBackend()) {
    this.backend = backend;
  }

  get isRunning(): boolean {
    return this.running;
  }

  setEvents(events: RelayTransportEvents): void {
    this.events = events;
  }

  async start(): Promise<void> {
    if (this.running) return;
    if (!this.backend.available) {
      throw new RelayError(
        RelayErrorCode.SdrUnavailable,
        `Steam SDR transport unavailable: ${this.backend.unavailableReason ?? 'backend reports unavailable'}`,
      );
    }
    this.backend.setEvents({
      onDatagram: (peerId, data) => this.events.onMessage?.(peerId, data),
      onPeerConnected: (peerId) => this.events.onPeerConnected?.(peerId),
      onPeerDisconnected: (peerId) => this.events.onPeerDisconnected?.(peerId),
    });
    await this.backend.listen();
    this.running = true;
  }

  async stop(): Promise<void> {
    if (!this.running) return;
    this.running = false;
    await this.backend.close();
  }

  async send(peerId: string, data: Uint8Array): Promise<boolean> {
    if (!this.running) return false;
    return this.backend.send(peerId, data);
  }
}

/** Minimal socket surface the WebSocket transport needs (ws-compatible). */
export interface RelaySocket {
  send(data: Uint8Array): void;
  close(): void;
  /** Optional receive hook (the `ws` package exposes a 'message' event). */
  setMessageHandler?(handler: (data: Uint8Array) => void): void;
  /** Optional disconnect hook (the `ws` package exposes a 'close' event). */
  setCloseHandler?(handler: () => void): void;
}

/** A connected WebSocket client as seen by the transport. */
export interface RelayWsSocket extends RelaySocket {
  /** Stable peer id supplied by the accept layer (e.g. after OpenID auth). */
  peerId?: string;
  /** Remote address used as a fallback peer identity. */
  remoteAddress?: string;
}

/** Minimal WebSocket server surface the transport needs (ws-compatible). */
export interface RelayWsServer {
  setConnectionHandler(handler: (socket: RelayWsSocket) => void): void;
  close(): Promise<void>;
}

/** Builds the underlying WebSocket server; real `ws` wiring lands in Phase 11.11. */
export type WsServerFactory = (options: { host: string; port: number }) => Promise<RelayWsServer>;

export interface WebSocketTransportOptions {
  /** Injected server factory — keeps the `ws` dependency out of this module. */
  createServer: WsServerFactory;
  /** Bind address; defaults to '0.0.0.0'. */
  host?: string;
  /** Listen port; defaults to {@link DEFAULT_RELAY_PORT}. */
  port?: number;
}

/** Default relay port from design/Orbit.md §11.1. */
export const DEFAULT_RELAY_PORT = 2061;

/** RelayTransport over an injected WebSocket server factory. */
export class WebSocketTransport implements RelayTransport {
  readonly kind = TransportKind.WebSocket;

  private readonly options: WebSocketTransportOptions;
  private events: RelayTransportEvents = {};
  private server: RelayWsServer | null = null;
  private readonly sockets = new Map<string, RelaySocket>();
  private nextPeerSeq = 0;
  private running = false;

  constructor(options: WebSocketTransportOptions) {
    this.options = options;
  }

  get isRunning(): boolean {
    return this.running;
  }

  setEvents(events: RelayTransportEvents): void {
    this.events = events;
  }

  async start(): Promise<void> {
    if (this.running) return;
    const server = await this.options.createServer({
      host: this.options.host ?? '0.0.0.0',
      port: this.options.port ?? DEFAULT_RELAY_PORT,
    });
    server.setConnectionHandler((socket) => this.handleConnection(socket));
    this.server = server;
    this.running = true;
  }

  async stop(): Promise<void> {
    if (!this.running) return;
    this.running = false;
    const sockets = [...this.sockets.values()];
    this.sockets.clear();
    for (const socket of sockets) {
      socket.close();
    }
    const server = this.server;
    this.server = null;
    if (server) await server.close();
  }

  async send(peerId: string, data: Uint8Array): Promise<boolean> {
    const socket = this.sockets.get(peerId);
    if (!socket) return false;
    socket.send(data);
    return true;
  }

  private handleConnection(socket: RelayWsSocket): void {
    const peerId = this.assignPeerId(socket);
    this.sockets.set(peerId, socket);
    socket.setMessageHandler?.((data) => this.events.onMessage?.(peerId, data));
    socket.setCloseHandler?.(() => {
      // Ignore stale sockets: a replaced or already-removed socket must not
      // unregister the peer that took its place.
      if (this.sockets.get(peerId) !== socket) return;
      this.sockets.delete(peerId);
      this.events.onPeerDisconnected?.(peerId);
    });
    this.events.onPeerConnected?.(peerId);
  }

  /**
   * Peer identity policy (scaffold): an explicit id from the accept layer
   * wins, then the remote address, then a sequential placeholder. Real
   * identity binding arrives with OpenID auth (Phase 0.20).
   */
  private assignPeerId(socket: RelayWsSocket): string {
    if (socket.peerId) return socket.peerId;
    if (socket.remoteAddress) return socket.remoteAddress;
    return `ws-peer-${++this.nextPeerSeq}`;
  }
}
/** Options for constructing a {@link RelayServer}. */
export interface RelayServerOptions {
  /** Transports to register up front; equivalent to addTransport() for each. */
  transports?: RelayTransport[];
  /** Invoked for every inbound message after fan-out routing completes. */
  onRoutedMessage?: (envelope: RelayEnvelope) => void;
}

/**
 * Dual-transport relay scaffold.
 *
 * Owns the peer registry and the unified message routing: a message arriving
 * on any transport is wrapped in a {@link RelayEnvelope} and fanned out to
 * every connected peer except the sender, or delivered to one specific peer
 * when `to` is set — regardless of which transport each side speaks.
 */
export class RelayServer {
  private readonly options: RelayServerOptions;
  private readonly transports = new Map<TransportKind, RelayTransport>();
  private readonly peersByTransport = new Map<TransportKind, Set<string>>();
  private running = false;

  constructor(options: RelayServerOptions = {}) {
    this.options = options;
    for (const transport of options.transports ?? []) {
      this.addTransport(transport);
    }
  }

  get isRunning(): boolean {
    return this.running;
  }

  /** Register a transport (one per kind) and wire its events into routing. */
  addTransport(transport: RelayTransport): void {
    const kind = transport.kind;
    if (this.transports.has(kind)) {
      throw new RelayError(
        RelayErrorCode.TransportAlreadyAdded,
        `A ${kind} transport is already registered`,
      );
    }
    this.transports.set(kind, transport);
    this.peersByTransport.set(kind, new Set());
    transport.setEvents({
      onMessage: (peerId, data) => {
        void this.handleInbound(kind, peerId, data);
      },
      onPeerConnected: (peerId) => {
        this.peersByTransport.get(kind)?.add(peerId);
      },
      onPeerDisconnected: (peerId) => {
        this.peersByTransport.get(kind)?.delete(peerId);
      },
    });
  }

  /**
   * Start every registered transport. If any leg fails, the ones that did
   * start are stopped again and the first error is rethrown — the relay never
   * runs half-listening.
   */
  async start(): Promise<void> {
    if (this.running) return;
    const transports = [...this.transports.values()];
    const results = await Promise.allSettled(transports.map((transport) => transport.start()));
    const failed = results.find((result) => result.status === 'rejected');
    if (failed) {
      await Promise.allSettled(
        transports.map((transport) => (transport.isRunning ? transport.stop() : Promise.resolve())),
      );
      throw failed.reason;
    }
    this.running = true;
  }

  /** Stop every transport and drop the peer registry. */
  async stop(): Promise<void> {
    if (!this.running) return;
    this.running = false;
    await Promise.allSettled([...this.transports.values()].map((transport) => transport.stop()));
    for (const peerIds of this.peersByTransport.values()) {
      peerIds.clear();
    }
  }

  /** Snapshot of every connected peer across all transports. */
  listPeers(): RelayPeerInfo[] {
    const peers: RelayPeerInfo[] = [];
    for (const [kind, peerIds] of this.peersByTransport) {
      for (const peerId of peerIds) {
        peers.push({ peerId, transport: kind });
      }
    }
    return peers;
  }

  /** Send a payload to one specific peer via whichever transport it is on. */
  async sendTo(peerId: string, data: Uint8Array): Promise<boolean> {
    for (const [kind, peerIds] of this.peersByTransport) {
      if (!peerIds.has(peerId)) continue;
      const transport = this.transports.get(kind);
      return transport ? transport.send(peerId, data) : false;
    }
    return false;
  }

  /** Broadcast a payload to every connected peer on every transport. */
  async broadcast(data: Uint8Array): Promise<boolean> {
    const deliveries: Array<Promise<boolean>> = [];
    for (const [kind, peerIds] of this.peersByTransport) {
      const transport = this.transports.get(kind);
      if (!transport) continue;
      for (const peerId of peerIds) {
        deliveries.push(transport.send(peerId, data));
      }
    }
    if (deliveries.length === 0) return false;
    const results = await Promise.all(deliveries);
    return results.some(Boolean);
  }

  /**
   * Unified routing: deliver an envelope to its target peer, or fan it out to
   * every connected peer except the sender. Returns true when at least one
   * delivery succeeded.
   */
  async route(envelope: RelayEnvelope): Promise<boolean> {
    if (envelope.to !== null) {
      return this.sendTo(envelope.to, envelope.data);
    }
    const deliveries: Array<Promise<boolean>> = [];
    for (const [kind, peerIds] of this.peersByTransport) {
      const transport = this.transports.get(kind);
      if (!transport) continue;
      for (const peerId of peerIds) {
        // Never echo an inbound message back to the peer that sent it.
        if (envelope.via === kind && peerId === envelope.from) continue;
        deliveries.push(transport.send(peerId, envelope.data));
      }
    }
    if (deliveries.length === 0) return false;
    const results = await Promise.all(deliveries);
    return results.some(Boolean);
  }

  /** Wrap an inbound transport message in an envelope and route it. */
  private async handleInbound(via: TransportKind, from: string, data: Uint8Array): Promise<void> {
    const envelope: RelayEnvelope = { from, to: null, via, data };
    await this.route(envelope);
    this.options.onRoutedMessage?.(envelope);
  }
}
