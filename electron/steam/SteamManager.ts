import {
  DEFAULT_MAX_PLAYERS,
  PROJECT_TAG,
  PROJECT_TAG_KEY,
  SteamJoinResult,
  mapJoinFailure,
  usablePersonaName,
  type FindSessionsOptions,
  type HostOptions,
  type LobbyInfo,
  type SteamEvent,
  type SteamStatus,
} from '../../src/network/SteamworksIntegration';
import { Logger } from '@orbit-second-stage/logger';

/** steamworks.js LobbyType values (const enum — numeric literals). */
const LobbyType = { Private: 0, Public: 2 } as const;

/** steamworks.js SendType.Unreliable. */
const SEND_TYPE_UNRELIABLE = 0;

/** Maximum send attempts before giving up (archived-ticket requirement). */
const MAX_SEND_ATTEMPTS = 3;

/**
 * P2P session probes: SendP2PPacket silently fails (or queues into the void)
 * when no P2P session exists with the recipient. Sessions are established by
 * the RECEIVING side accepting via acceptP2PSession when a p2PSessionRequest
 * callback fires — so each side must probe the other to trigger that exchange.
 * We send a tiny probe packet to every known member after host/join and on
 * every peer-joined event; the recipient's auto-accept (registered in
 * registerCallbacks) completes the session bidirectionally.
 */
const P2P_PROBE = new Uint8Array([0x53, 0x4f]); // "SO" — session-open probe

/** Inbound P2P poll interval in ms. steamworks.js pumps its own Steam
 *  callbacks internally (30 Hz, started by init()); this timer only drains
 *  readP2PPacket, which the library does not do for us. */
const INBOUND_POLL_INTERVAL_MS = 10;

/**
 * P2P session re-probe interval in ms. Lobby membership callbacks and the
 * p2PSessionRequest exchange are asynchronous — a just-joined peer may not
 * appear in getMembers() immediately, and even after probes go out the
 * recipient needs ~1s to accept. Re-probing every 2s while in a session
 * ensures P2P sessions establish regardless of callback timing.
 */
const P2P_REPROBE_INTERVAL_MS = 2000;

/** Lobby metadata keys written on host (read back by toLobbyInfo). */
const KEY_SERVER_NAME = 'serverName';
const KEY_OWNER = 'owner';
const KEY_IS_PRIVATE = 'isPrivate';

/**
 * steamworks.js callbacks.d.ts declares ChatMemberStateChange as a numeric
 * const enum (Entered=0, Left=1), but the napi boundary delivers the enum's
 * STRING NAME at runtime ('Entered'/'Left' — confirmed by live two-instance
 * logs 2026-12-09). Accept both forms so peer-joined/peer-left fire against
 * whichever representation the binding actually sends.
 */
const MEMBER_STATE_ENTERED: ReadonlySet<string | number> = new Set(['Entered', 0]);
const MEMBER_STATE_LEFT: ReadonlySet<string | number> = new Set(['Left', 1]);

/**
 * steamworks.js callback.SteamCallback enum values (client.d.ts). The napi
 * boundary expects these as numbers — passing the string names throws
 * "Failed to convert napi value into enum `SteamCallback`". The .d.ts keys of
 * CallbackReturns are computed enum keys, so `keyof CallbackReturns` is numeric.
 */
const CALLBACK_LOBBY_CHAT_UPDATE = 5;
const CALLBACK_P2P_SESSION_REQUEST = 6;

/** The slice of the steamworks.js client this manager touches (mockable). */
export interface SteamClientLike {
  localplayer: {
    getSteamId(): { steamId64: bigint };
    getName(): string;
  };
  matchmaking: {
    createLobby(lobbyType: number, maxMembers: number): Promise<SteamLobbyLike>;
    joinLobby(lobbyId: bigint): Promise<SteamLobbyLike>;
    getLobbies(): Promise<SteamLobbyLike[]>;
  };
  networking: {
    sendP2PPacket(steamId64: bigint, sendType: number, data: Uint8Array): boolean;
    isP2PPacketAvailable(): number;
    /** steamworks.js fills `data` with the full requested buffer; `size` is
     *  the actual packet length (see pumpInboundMessages). */
    readP2PPacket(size: number): { data: Uint8Array; size: number; steamId: { steamId64: bigint } };
    acceptP2PSession(steamId64: bigint): void;
  };
  auth: {
    getAuthTicketForWebApi(
      identity: string,
      timeoutSeconds?: number,
    ): Promise<{ getBytes(): Uint8Array }>;
  };
  callback: {
    register(steamCallback: number, handler: (value: never) => void): { disconnect(): void };
  };
}

/** The slice of a steamworks.js Lobby this manager touches (mockable). */
export interface SteamLobbyLike {
  id: bigint;
  /** steamworks.js resolves joinLobby with a wrapper; .join() performs the
   *  native JoinLobby and resolves with the live Lobby object. */
  join(): Promise<SteamLobbyLike>;
  leave(): void;
  getMemberCount(): bigint;
  getMemberLimit(): bigint | null;
  getOwner(): { steamId64: bigint };
  getMembers(): Array<{ steamId64: bigint }>;
  setJoinable(joinable: boolean): boolean;
  setData(key: string, value: string): boolean;
  getData(key: string): string | null;
}

/**
 * The steamworks.js module surface SteamManager consumes.
 *
 * Deliberately no `runCallbacks`: the real package's init() starts its own
 * internal 30 Hz callback pump and does not re-export runCallbacks at the
 * module level (see node_modules/steamworks.js/index.js), so the manager only
 * needs to poll inbound P2P packets itself.
 */
export interface SteamworksModule {
  init(appId?: number): SteamClientLike;
  electronEnableSteamOverlay(disableEachFrameInvalidation?: boolean): void;
}

type EventName = SteamEvent['type'];
type EventHandler = (event: SteamEvent) => void;

/**
 * Main-process Steam SDK wrapper — the MOSS-shaped session lifecycle owner.
 *
 * Mirrors UMOSSSessionSubsystem: hostSession / findSessions / joinSession /
 * leaveSession with typed results and delegate-style events. The only file in
 * the codebase that imports `steamworks.js`. Every public method degrades
 * safely when Steam is unavailable so CI never needs a running Steam client.
 */
export class SteamManager {
  private client: SteamClientLike | null = null;
  private status: SteamStatus = {
    available: false,
    appId: 0,
    identity: null,
    error: 'not-initialized',
  };
  private lobby: SteamLobbyLike | null = null;
  private cachedLobbies: SteamLobbyLike[] = [];
  private pumpTimer: ReturnType<typeof setInterval> | null = null;
  private reprobeTimer: ReturnType<typeof setInterval> | null = null;
  private callbackHandles: Array<{ disconnect(): void }> = [];
  private handlers = new Set<EventHandler>();
  private messageHandler: ((from: string, data: Uint8Array) => void) | null = null;
  private knownMembers = new Set<string>();

  /**
   * @param steamworks - the loaded steamworks.js module, or null when the
   *   native binding failed to load (e.g. missing binary in a packaged app).
   *   A null module degrades exactly like "Steam not running".
   */
  constructor(private readonly steamworks: SteamworksModule | null = null) {}

  /** Initialize the Steam client. Never throws — failure yields available:false. */
  init(appId: number): SteamStatus {
    this.status = { available: false, appId, identity: null, error: null };
    try {
      if (!this.steamworks) {
        throw new Error('steamworks.js module unavailable');
      }
      this.client = this.steamworks.init(appId);
      const steamId = this.client.localplayer.getSteamId().steamId64.toString();
      // Steam can hand back "[unknown]" placeholders for private profiles.
      this.status.identity = {
        steamId,
        personaName: usablePersonaName(this.client.localplayer.getName()) ?? '',
      };
      this.status.available = true;
      Logger.info('[SteamManager] init ok', {
        appId,
        self: steamId,
        personaName: this.status.identity.personaName,
      });
      this.startPump();
      try {
        this.registerCallbacks();
        Logger.info('[SteamManager] callbacks registered (LobbyChatUpdate=5, P2PSessionRequest=6)');
      } catch (error) {
        // Callback registration is best-effort: Steam is connected and lobby
        // operations work without it — only peer-joined/peer-left events and
        // P2P auto-accept are lost. Keeping available:true means the status
        // never claims "unavailable" while the SDK is actually live (and no
        // confusing available+error combination can be observed).
        Logger.error('[SteamManager] callback registration failed:', error);
        this.emitError(`callback registration failed: ${errorMessage(error)}`);
      }
    } catch (error) {
      this.client = null;
      this.status.error = error instanceof Error ? error.message : String(error);
      Logger.error('[SteamManager] init failed:', error);
    }
    return this.getStatus();
  }

  /** Stop the callback pump, leave the lobby, and release all subscriptions. */
  shutdown(): void {
    if (this.pumpTimer !== null) {
      clearInterval(this.pumpTimer);
      this.pumpTimer = null;
    }
    this.stopReprobe();
    for (const handle of this.callbackHandles) {
      handle.disconnect();
    }
    this.callbackHandles = [];
    try {
      this.lobby?.leave();
    } catch {
      // Best-effort cleanup; Steam may already be gone.
    }
    this.lobby = null;
    this.handlers.clear();
    this.messageHandler = null;
  }

  getStatus(): SteamStatus {
    return { ...this.status, identity: this.status.identity ? { ...this.status.identity } : null };
  }

  /** MOSS HostSession: create a lobby and advertise it (listen-server host). */
  async hostSession(options: HostOptions = {}): Promise<boolean> {
    if (!this.requireAvailable('hostSession')) return false;
    // MOSS bCreateAfterDestroy pattern: tear down any existing session first.
    if (this.lobby) {
      await this.destroyLobby();
    }
    const maxPlayers =
      options.maxPlayers && options.maxPlayers > 0 ? options.maxPlayers : DEFAULT_MAX_PLAYERS;
    const lobbyType = options.isPrivate ? LobbyType.Private : LobbyType.Public;
    try {
      const lobby = await this.client!.matchmaking.createLobby(lobbyType, maxPlayers);
      this.lobby = lobby;
      const identity = this.status.identity!;
      lobby.setData(KEY_SERVER_NAME, options.serverName ?? '');
      lobby.setData(KEY_OWNER, identity.personaName);
      lobby.setData(KEY_IS_PRIVATE, String(Boolean(options.isPrivate)));
      // MOSS ProjectTag: identifies this as an Orbit Second Stage server so
      // findSessions can filter out unrelated lobbies (see FindSessionsOptions).
      lobby.setData(PROJECT_TAG_KEY, PROJECT_TAG);
      this.knownMembers = new Set([identity.steamId]);
      Logger.info('[SteamManager] hostSession: lobby created', {
        lobbyId: lobby.id.toString(),
        self: identity.steamId,
      });
      this.emit({ type: 'host-complete', success: true });
      // Probe any members already present (rare for a fresh lobby, but cheap).
      this.probeP2PSessions();
      // Start periodic re-probe: catches peers who join after host-complete
      // and handles Steam cache lag in getMembers().
      this.startReprobe();
      return true;
    } catch (error) {
      this.emitError(`hostSession failed: ${errorMessage(error)}`);
      this.emit({ type: 'host-complete', success: false });
      return false;
    }
  }

  /**
   * MOSS FindSessions + HandleFindSessionsComplete. steamworks.js exposes no
   * server-side lobby-list filters, so the ProjectTag/serverName match happens
   * client-side over the full getLobbies() result — the same double-check MOSS
   * applies to each search result. Filtering by the project tag keeps unrelated
   * Spacewar lobbies out of the list entirely.
   */
  async findSessions(options: FindSessionsOptions = {}): Promise<LobbyInfo[]> {
    if (!this.requireAvailable('findSessions')) return [];
    try {
      const lobbies = await this.client!.matchmaking.getLobbies();
      // null disables the tag filter (debugging); undefined uses PROJECT_TAG.
      const tag = options.projectTag === null ? null : (options.projectTag ?? PROJECT_TAG);
      const name = options.serverName?.trim().toLowerCase();
      const matched = lobbies.filter((lobby) => {
        if (tag !== null && this.readLobbyData(lobby, PROJECT_TAG_KEY) !== tag) return false;
        if (
          name !== undefined &&
          this.readLobbyData(lobby, KEY_SERVER_NAME).trim().toLowerCase() !== name
        ) {
          return false;
        }
        return true;
      });
      const capped =
        options.maxResults && options.maxResults > 0
          ? matched.slice(0, options.maxResults)
          : matched;
      this.cachedLobbies = capped;
      const infos = capped.map((lobby) => this.toLobbyInfo(lobby));
      // MOSS: "Sessions matching the project: %d of %d."
      Logger.info('[SteamManager] findSessions', {
        fetched: lobbies.length,
        matched: infos.length,
        tag,
        serverName: options.serverName ?? null,
      });
      this.emit({ type: 'session-list-updated', lobbies: infos, success: true });
      return infos;
    } catch (error) {
      this.emitError(`findSessions failed: ${errorMessage(error)}`);
      this.emit({ type: 'session-list-updated', lobbies: [], success: false });
      return [];
    }
  }

  /** MOSS JoinSessionByIndex: join from the cached findSessions results. */
  async joinSessionByIndex(index: number): Promise<SteamJoinResult> {
    const lobby = this.cachedLobbies[index];
    if (!lobby) {
      return this.failJoin(
        SteamJoinResult.SessionDoesNotExist,
        `no cached session at index ${index}`,
      );
    }
    return this.joinSession(lobby.id.toString());
  }

  /** MOSS JoinSession: join by lobby id with a typed result. */
  async joinSession(lobbyId: string): Promise<SteamJoinResult> {
    if (!this.requireAvailable('joinSession')) return SteamJoinResult.UnknownError;
    try {
      const joined = await this.client!.matchmaking.joinLobby(BigInt(lobbyId));
      // steamworks.js resolves joinLobby with a Lobby wrapper; the native
      // JoinLobby call only happens via .join() on it. Without this the client
      // is not actually a member and receives no lobby callbacks.
      const lobby = await joined.join();
      this.lobby = lobby;
      // Log the raw membership snapshot: Steam's lobby cache can lag behind
      // join(), and an empty/stale list here is exactly why probes find no
      // targets (the re-probe timer is the recovery path).
      const rawMembers = lobby.getMembers().map((m) => m.steamId64.toString());
      // Verify the lobby identity: joining lobbies[0] of an unfiltered list
      // lands in a stranger's game (Spacewar has thousands of lobbies).
      const serverName = this.readLobbyData(lobby, KEY_SERVER_NAME);
      const projectTag = this.readLobbyData(lobby, PROJECT_TAG_KEY);
      Logger.info('[SteamManager] joinSession: joined', {
        lobbyId: lobby.id.toString(),
        self: this.status.identity?.steamId,
        rawMembers,
        serverName,
        projectTag,
      });
      if (projectTag !== PROJECT_TAG) {
        Logger.warn(
          '[SteamManager] joinSession: lobby has no matching project tag — this is probably not an Orbit Second Stage server',
        );
      }
      this.knownMembers = new Set(rawMembers.filter((id) => id !== this.status.identity?.steamId));
      this.emit({ type: 'join-complete', success: true, result: SteamJoinResult.Success });
      // Probe every existing member so P2P sessions get established in both
      // directions before the first real send.
      this.probeP2PSessions();
      // Start periodic re-probe: the host may not appear in getMembers()
      // immediately due to Steam cache lag, and the p2PSessionRequest exchange
      // is asynchronous (~1s). Re-probing every 2s ensures delivery works
      // regardless of callback timing.
      this.startReprobe();
      return SteamJoinResult.Success;
    } catch (error) {
      const result = mapJoinFailure(error instanceof Error ? error : String(error));
      this.emitError(`joinSession(${lobbyId}) failed: ${errorMessage(error)}`);
      this.emit({ type: 'join-complete', success: false, result });
      return result;
    }
  }

  /** MOSS LeaveSession: destroy or leave the current session. */
  async leaveSession(): Promise<void> {
    if (!this.requireAvailable('leaveSession')) return;
    const success = await this.destroyLobby();
    this.emit({ type: 'session-destroyed', success });
  }

  /** Broadcast bytes to every other lobby member; retries up to 3 times. */
  async sendToLobby(data: Uint8Array): Promise<boolean> {
    if (!this.requireAvailable('sendToLobby')) return false;
    if (!this.lobby) {
      this.emitError('sendToLobby called without an active session');
      return false;
    }
    const targets = this.lobby
      .getMembers()
      .map((m) => m.steamId64.toString())
      .filter((id) => id !== this.status.identity?.steamId);
    Logger.debug('[SteamManager] sendToLobby', { bytes: data.length, targets });
    if (targets.length === 0) {
      // getMembers() lagging behind join() yields an empty target list; the
      // broadcast then "succeeds" while delivering to nobody. Surface it.
      Logger.warn('[SteamManager] sendToLobby: lobby shows no peers — packet delivered to nobody');
    }
    for (const target of targets) {
      let delivered = false;
      for (let attempt = 0; attempt < MAX_SEND_ATTEMPTS && !delivered; attempt++) {
        try {
          delivered = this.client!.networking.sendP2PPacket(
            BigInt(target),
            SEND_TYPE_UNRELIABLE,
            data,
          );
        } catch {
          delivered = false;
        }
        Logger.debug('[SteamManager] sendToLobby attempt', { target, attempt, delivered });
      }
      if (!delivered) {
        this.emitError(
          `sendToLobby: failed to deliver packet to ${target} after ${MAX_SEND_ATTEMPTS} attempts`,
        );
        return false;
      }
    }
    return true;
  }

  /** Register the inbound message handler (pumped from readP2PPacket). */
  onMessage(handler: (from: string, data: Uint8Array) => void): void {
    this.messageHandler = handler;
  }

  /**
   * Sends a tiny probe packet to every known member (excluding self) to
   * trigger the p2PSessionRequest → acceptP2PSession exchange that establishes
   * P2P sessions. Fire-and-forget: failures are not surfaced because the
   * recipient's auto-accept is what matters, and sendToLobby retries handle
   * any residual delivery issues.
   *
   * Probes target BOTH knownMembers (acknowledged via callback) AND any
   * members visible in the live lobby object (catches Steam cache lag where
   * getMembers() shows peers before lobbyChatUpdate fires). The probe target
   * list is local — it does NOT mutate knownMembers, which remains the
   * authoritative "peers acknowledged via callback" set for peer-joined dedup.
   */
  private probeP2PSessions(): void {
    if (!this.client || !this.status.available) return;
    const self = this.status.identity?.steamId;
    // Build a local probe target set: knownMembers + live lobby members.
    const targets = new Set(this.knownMembers);
    if (this.lobby) {
      try {
        for (const m of this.lobby.getMembers()) {
          targets.add(m.steamId64.toString());
        }
      } catch {
        // Lobby object may be stale; use knownMembers as-is.
      }
    }
    const probeTargets = [...targets].filter((member) => member !== self);
    Logger.debug('[SteamManager] probe: sending to', probeTargets);
    for (const member of probeTargets) {
      try {
        const queued = this.client.networking.sendP2PPacket(
          BigInt(member),
          SEND_TYPE_UNRELIABLE,
          P2P_PROBE,
        );
        Logger.debug('[SteamManager] probe sent', { target: member, queued });
      } catch (error) {
        // Best-effort; the recipient may not be reachable yet.
        Logger.debug('[SteamManager] probe threw', { target: member, error: errorMessage(error) });
      }
    }
  }

  /** Start the periodic re-probe timer (idempotent). */
  private startReprobe(): void {
    if (this.reprobeTimer !== null) return;
    Logger.debug(`[SteamManager] re-probe timer started (${P2P_REPROBE_INTERVAL_MS}ms)`);
    this.reprobeTimer = setInterval(() => this.probeP2PSessions(), P2P_REPROBE_INTERVAL_MS);
  }

  /** Stop the periodic re-probe timer. */
  private stopReprobe(): void {
    if (this.reprobeTimer !== null) {
      Logger.debug('[SteamManager] re-probe timer stopped');
      clearInterval(this.reprobeTimer);
      this.reprobeTimer = null;
    }
  }

  /** Session auth ticket bytes for web-API verification; null when unavailable. */
  async getAuthTicket(): Promise<number[] | null> {
    if (!this.requireAvailable('getAuthTicket')) return null;
    try {
      const identity = this.status.identity!.steamId;
      const ticket = await this.client!.auth.getAuthTicketForWebApi(identity);
      return Array.from(ticket.getBytes());
    } catch (error) {
      this.emitError(`getAuthTicket failed: ${errorMessage(error)}`);
      return null;
    }
  }

  /** Subscribe to manager events; returns an unsubscribe function. */
  on(evt: EventName | '*', handler: EventHandler): () => void {
    const wrapped: EventHandler = (event) => {
      if (evt === '*' || event.type === evt) handler(event);
    };
    this.handlers.add(wrapped);
    return () => this.handlers.delete(wrapped);
  }

  // --- internals -----------------------------------------------------------

  private startPump(): void {
    this.pumpTimer = setInterval(() => {
      // pumpInboundMessages swallows its own transient errors, so nothing in
      // this tick may throw — a throw would kill the interval silently.
      this.pumpInboundMessages();
    }, INBOUND_POLL_INTERVAL_MS);
  }

  private pumpInboundMessages(): void {
    if (!this.client) return;
    try {
      while (this.client.networking.isP2PPacketAvailable() > 0) {
        const packet = this.client.networking.readP2PPacket(65536);
        const from = packet.steamId.steamId64.toString();
        // steamworks.js fills `data` with the full requested buffer and reports
        // the real length in `size`. Slice before inspecting or forwarding —
        // otherwise probe detection (length === 2) never matches and every
        // packet looks like 65536 bytes (live logs 2026-12-09).
        const data = packet.data.subarray(0, packet.size);
        // Drop session-open probes silently — they exist only to trigger the
        // p2PSessionRequest → accept exchange, not to carry game data.
        if (data.length === P2P_PROBE.length && data.every((byte, i) => byte === P2P_PROBE[i])) {
          Logger.debug('[SteamManager] inbound: dropped probe from', from);
          continue;
        }
        Logger.info('[SteamManager] inbound: message received', { from, bytes: data.length });
        this.messageHandler?.(from, data);
      }
    } catch {
      // Transient read failures are ignored; the next pump tick retries.
    }
  }

  private registerCallbacks(): void {
    const client = this.client!;
    this.callbackHandles.push(
      client.callback.register(
        CALLBACK_LOBBY_CHAT_UPDATE,
        (value: { lobby: bigint; user_changed: bigint; member_state_change: string | number }) => {
          // Log the raw callback payload: if `lobby` arrives as anything other
          // than the bigint we compare against, the guard below silently drops
          // every membership change and peer-joined never fires.
          Logger.debug('[SteamManager] lobbyChatUpdate', {
            lobby: String(value.lobby),
            lobbyType: typeof value.lobby,
            userChanged: String(value.user_changed),
            memberStateChange: value.member_state_change,
            currentLobbyId: this.lobby ? String(this.lobby.id) : null,
          });
          if (this.lobby && value.lobby !== this.lobby.id) {
            Logger.debug('[SteamManager] lobbyChatUpdate ignored: different lobby');
            return;
          }
          const id = value.user_changed.toString();
          if (MEMBER_STATE_ENTERED.has(value.member_state_change) && !this.knownMembers.has(id)) {
            this.knownMembers.add(id);
            Logger.info('[SteamManager] peer joined', { steamId: id });
            this.emit({ type: 'peer-joined', steamId: id, personaName: '' });
            // New member: probe them so a P2P session exists before they send.
            this.probeP2PSessions();
          } else if (
            MEMBER_STATE_LEFT.has(value.member_state_change) &&
            this.knownMembers.delete(id)
          ) {
            Logger.info('[SteamManager] peer left', { steamId: id });
            this.emit({ type: 'peer-left', steamId: id });
          }
        },
      ),
      client.callback.register(CALLBACK_P2P_SESSION_REQUEST, (value: { remote: bigint }) => {
        Logger.info('[SteamManager] p2PSessionRequest from', String(value.remote));
        try {
          client.networking.acceptP2PSession(value.remote);
          Logger.debug('[SteamManager] p2PSession accepted', String(value.remote));
        } catch (error) {
          // Auto-accept is best-effort.
          Logger.error('[SteamManager] acceptP2PSession failed:', error);
        }
      }),
    );
  }

  /** Leave + clear the current lobby. Returns whether cleanup succeeded. */
  private async destroyLobby(): Promise<boolean> {
    Logger.debug('[SteamManager] destroyLobby', {
      lobbyId: this.lobby ? String(this.lobby.id) : null,
    });
    const lobby = this.lobby;
    this.lobby = null;
    this.knownMembers.clear();
    this.stopReprobe();
    if (!lobby) return true;
    try {
      lobby.leave();
      return true;
    } catch (error) {
      this.emitError(`destroyLobby failed: ${errorMessage(error)}`);
      return false;
    }
  }

  /** Safe lobby data read — getData can throw on stale or invalid lobbies. */
  private readLobbyData(lobby: SteamLobbyLike, key: string): string {
    try {
      return lobby.getData(key) ?? '';
    } catch {
      return '';
    }
  }

  private toLobbyInfo(lobby: SteamLobbyLike): LobbyInfo {
    return {
      lobbyId: lobby.id.toString(),
      serverName: this.readLobbyData(lobby, KEY_SERVER_NAME),
      ownerName: this.readLobbyData(lobby, KEY_OWNER),
      currentPlayers: Number(lobby.getMemberCount()),
      maxPlayers:
        lobby.getMemberLimit() === null ? DEFAULT_MAX_PLAYERS : Number(lobby.getMemberLimit()),
      isPrivate: this.readLobbyData(lobby, KEY_IS_PRIVATE) === 'true',
    };
  }

  private requireAvailable(method: string): boolean {
    if (this.client && this.status.available) return true;
    this.emitError(`${method} called but Steam is unavailable: ${this.status.error ?? 'unknown'}`);
    return false;
  }

  private failJoin(result: SteamJoinResult, message: string): SteamJoinResult {
    this.emitError(message);
    this.emit({ type: 'join-complete', success: false, result });
    return result;
  }

  private emitError(message: string): void {
    this.emit({ type: 'error', message });
  }

  private emit(event: SteamEvent): void {
    for (const handler of [...this.handlers]) {
      handler(event);
    }
  }
}

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
