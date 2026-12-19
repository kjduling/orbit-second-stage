/**
 * Steam integration contract module (Phase 0.19).
 *
 * Pure TypeScript — no native imports — so the Electron main process, the
 * preload bridge, the renderer, and the test suite all share one vocabulary.
 * The only file allowed to import `steamworks.js` is
 * `electron/steam/SteamManager.ts`.
 *
 * Type design mirrors the MOSS plugin's MOSSTypes.h (UE session model).
 */

/** Default test App ID: Valve's Spacewar. Override with STEAM_APP_ID env var. */
export const DEFAULT_STEAM_APP_ID = 480;

/** Default lobby size cap when HostOptions.maxPlayers is omitted. */
export const DEFAULT_MAX_PLAYERS = 16;

/**
 * Unique project tag stamped on every lobby we host (MOSS ProjectTag pattern).
 * findSessions filters by it so unrelated lobbies — Spacewar alone has
 * thousands — never show up in the list or get joined by accident.
 */
export const PROJECT_TAG_KEY = 'projectTag';
/** The tag value stamped on every lobby we host (see {@link PROJECT_TAG_KEY}). */
export const PROJECT_TAG = 'orbit-second-stage';

/** Mirrors UE's EOnJoinSessionCompleteResult / MOSS's EMOSSJoinResult. */
export enum SteamJoinResult {
  Success = 'success',
  UnknownError = 'unknown-error',
  SessionFull = 'session-full',
  SessionDoesNotExist = 'session-does-not-exist',
  AlreadyInSession = 'already-in-session',
  CouldNotRetrieveAddress = 'could-not-retrieve-address',
  FailedToJoin = 'failed-to-join',
}

/** Mirrors FMOSSHostOptions. */
export interface HostOptions {
  /** Advertised lobby name (FMOSSHostOptions.ServerName equivalent). */
  serverName?: string;
  /** 0/undefined → use DEFAULT_MAX_PLAYERS. */
  maxPlayers?: number;
  /** Private lobbies are unlisted (Steam LobbyType.Private vs .Public). */
  isPrivate?: boolean;
}

/** Options for findSessions — MOSS FindSessions(MaxResults) + ProjectTag filter. */
export interface FindSessionsOptions {
  /** Cap on returned lobbies; 0/undefined → no cap (MOSS MaxSearchResults). */
  maxResults?: number;
  /** Case-insensitive exact match on serverName; omitted → no name filter. */
  serverName?: string;
  /** Project tag to require; defaults to PROJECT_TAG, null disables the filter (debugging). */
  projectTag?: string | null;
}

/** Mirrors FMOSSSessionInfo. */
export interface LobbyInfo {
  /** Steam lobby id as decimal string. */
  lobbyId: string;
  /** Advertised lobby name (HostOptions.serverName equivalent). */
  serverName: string;
  /** Persona name of the lobby owner. */
  ownerName: string;
  /** Players currently in the lobby. */
  currentPlayers: number;
  /** Lobby capacity ({@link DEFAULT_MAX_PLAYERS} when the host omitted one). */
  maxPlayers: number;
  /** True for unlisted lobbies. */
  isPrivate: boolean;
}

/** Local user identity (steamworks.js localplayer). */
export interface SteamIdentity {
  /** SteamID64 as decimal string. */
  steamId: string;
  /** Persona name of the signed-in user. */
  personaName: string;
}

/** What the renderer needs to know about Steam availability. */
export interface SteamStatus {
  /** True when steamworks.js initialized and Steam is running. */
  available: boolean;
  /** Steam app id the client is running against ({@link resolveAppId}). */
  appId: number;
  /** Signed-in user identity; null when unavailable. */
  identity: SteamIdentity | null;
  /** Populated when available === false (e.g. "Steam client not running"). */
  error: string | null;
}

/** Envelope for every main→renderer steam event (single IPC channel). */
export type SteamEvent =
  | { type: 'session-list-updated'; lobbies: LobbyInfo[]; success: boolean }
  | { type: 'host-complete'; success: boolean }
  | { type: 'join-complete'; success: boolean; result: SteamJoinResult }
  | { type: 'session-destroyed'; success: boolean }
  | { type: 'peer-joined'; steamId: string; personaName: string }
  | { type: 'peer-left'; steamId: string }
  | { type: 'message-received'; fromSteamId: string; data: number[] }
  | { type: 'error'; message: string };

/** IPC channel names — single source of truth for main + preload. */
export const SteamIpc = {
  status: 'steam:status',
  host: 'steam:host',
  findSessions: 'steam:find-sessions',
  join: 'steam:join',
  leave: 'steam:leave',
  send: 'steam:send',
  authTicket: 'steam:auth-ticket',
  /** Main → renderer push channel. */
  events: 'steam:event',
} as const;

/** Renderer-facing bridge shape exposed as window.steam by the preload. */
export interface SteamBridge {
  /** Current Steam availability + identity snapshot. */
  getStatus(): Promise<SteamStatus>;
  /** Host a lobby with the given options; resolves with success. */
  hostSession(options?: HostOptions): Promise<boolean>;
  /** List lobbies matching the filter (project tag applied by default). */
  findSessions(options?: FindSessionsOptions): Promise<LobbyInfo[]>;
  /** Join a lobby by id; resolves with the typed join result. */
  joinSession(lobbyId: string): Promise<SteamJoinResult>;
  /** Leave the current session/lobby. */
  leaveSession(): Promise<void>;
  /** Send raw bytes to every peer in the current lobby. */
  sendToLobby(data: Uint8Array): Promise<boolean>;
  /** Steamworks auth ticket for the current session, or null when unavailable. */
  getAuthTicket(): Promise<number[] | null>;
  /** Subscribe to main→renderer events; returns an unsubscribe function. */
  onEvent(callback: (event: SteamEvent) => void): () => void;
}

/** Resolve the App ID: STEAM_APP_ID env override → parsed int, else default. */
export function resolveAppId(env?: NodeJS.ProcessEnv): number {
  const raw = env?.STEAM_APP_ID;
  if (raw === undefined || raw === null || raw.trim() === '') {
    return DEFAULT_STEAM_APP_ID;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_STEAM_APP_ID;
}

/**
 * Values Steam substitutes when a real persona name is not available.
 * Ported from the steamtest PoC (PersonaName.ts): `GetFriendPersonaName`
 * returns `[unknown]` for private profiles / non-friends, and passing that
 * through would present a placeholder as though it were someone's name.
 */
const PLACEHOLDER_NAMES: ReadonlySet<string> = new Set(['[unknown]', '[unknown person]']);

/** Reports whether a value is a real, displayable persona name. */
export function isUsablePersonaName(name: string | null | undefined): boolean {
  if (name === null || name === undefined) return false;
  const trimmed = name.trim();
  if (trimmed.length === 0) return false;
  return !PLACEHOLDER_NAMES.has(trimmed.toLowerCase());
}

/** Normalizes a persona name, discarding placeholders and blanks. */
export function usablePersonaName(name: string | null | undefined): string | null {
  if (!isUsablePersonaName(name)) return null;
  return (name as string).trim();
}

/** Raw lobby shape as delivered by steamworks.js (bigint ids, optional fields). */
export interface RawLobby {
  /** Lobby id (bigint from steamworks.js; string/number tolerated). */
  id?: bigint | string | number;
  /** Current member count. */
  getMemberCount?(): bigint | number;
  /** Member limit, or null when unlimited/unknown. */
  getMemberLimit?(): bigint | number | null;
  /** Lobby owner reference (steamId64 when available). */
  getOwner?(): { steamId64?: bigint | string | number } | undefined | null;
  /** Reads a string lobby data key; undefined/null when absent. */
  getData?(key: string): string | null | undefined;
}

/** Invokes a steamworks.js accessor, swallowing throws into undefined. */
const safeCall = <T>(fn: () => T | undefined): T | undefined => {
  try {
    return fn();
  } catch {
    return undefined;
  }
};

/** Formats a bigint/string/number id as a decimal string ('0' when absent). */
const toDecimalString = (value: bigint | string | number | undefined | null): string => {
  if (value === undefined || value === null) return '0';
  return typeof value === 'bigint' ? value.toString() : String(value);
};

/** Coerces a bigint/number to a finite number, falling back when not finite. */
const toFiniteNumber = (value: bigint | number | null | undefined, fallback: number): number => {
  if (value === undefined || value === null) return fallback;
  const n = typeof value === 'bigint' ? Number(value) : value;
  return Number.isFinite(n) ? n : fallback;
};

/** Defensive mapping from a steamworks.js lobby object to LobbyInfo. */
export function toLobbyInfo(raw: RawLobby): LobbyInfo {
  const data = (key: string): string => safeCall(() => raw.getData?.(key)) ?? '';
  return {
    lobbyId: toDecimalString(raw.id),
    serverName: data('serverName') || data('server_name'),
    ownerName: data('owner'),
    currentPlayers: toFiniteNumber(
      safeCall(() => raw.getMemberCount?.()),
      0,
    ),
    maxPlayers: toFiniteNumber(
      safeCall(() => raw.getMemberLimit?.()),
      DEFAULT_MAX_PLAYERS,
    ),
    isPrivate: data('isPrivate') === 'true',
  };
}

/**
 * Map a steamworks.js join failure to the typed result enum.
 * Accepts numeric Steam result/error codes or thrown Error messages.
 */
export function mapJoinFailure(code: number | string | Error | undefined): SteamJoinResult {
  if (code instanceof Error) {
    return mapJoinFailure(code.message);
  }
  if (typeof code === 'number') {
    // Steam EResult values surfaced by steamworks.js join rejections.
    switch (code) {
      case 1: // k_EResultFail — generic failure
        return SteamJoinResult.FailedToJoin;
      case 2: // k_EResultNoConnection
        return SteamJoinResult.CouldNotRetrieveAddress;
      case 15: // k_EResultAccessDenied — lobby not joinable / full-ish
        return SteamJoinResult.SessionFull;
      case 17: // k_EResultTimeout
        return SteamJoinResult.CouldNotRetrieveAddress;
      case 34: // k_EResultInvalidParam — bad lobby id
        return SteamJoinResult.SessionDoesNotExist;
      default:
        return SteamJoinResult.UnknownError;
    }
  }
  const text = (code ?? '').toLowerCase();
  if (text.includes('full')) return SteamJoinResult.SessionFull;
  if (text.includes('does not exist') || text.includes('not exist') || text.includes('invalid')) {
    return SteamJoinResult.SessionDoesNotExist;
  }
  if (text.includes('already')) return SteamJoinResult.AlreadyInSession;
  if (text.includes('timeout') || text.includes('connection')) {
    return SteamJoinResult.CouldNotRetrieveAddress;
  }
  if (text.includes('fail')) return SteamJoinResult.FailedToJoin;
  return SteamJoinResult.UnknownError;
}

/**
 * Normalize an event payload for structured-clone-safe IPC transport:
 * Uint8Array/Buffer → number[] so it survives the contextBridge boundary.
 */
export function encodeEvent(event: SteamEvent): SteamEvent {
  if (event.type === 'message-received') {
    return { ...event, data: Array.from(event.data) };
  }
  return event;
}
