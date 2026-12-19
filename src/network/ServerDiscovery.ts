/**
 * Server discovery via IGameServersService/GetServerList (Phase 0.21).
 *
 * Pure TypeScript — no native imports, no hard fetch dependency — following the
 * contract-first pattern established by `RelayServer.ts` (Phase 0.18),
 * `SteamworksIntegration.ts` (Phase 0.19) and `OpenIdAuth.ts` (Phase 0.20).
 * The flow (design/implementation_plan.md §2.3, gap analysis decision D010):
 *
 * 1. A trusted backend queries Steam's `IGameServersService/GetServerList`
 *    Web API with a Publisher Key — see {@link HttpGameServersService}.
 * 2. The raw payload is parsed defensively into a normalized list of
 *    {@link DiscoveredServer} entries (addr/ip/port) — see
 *    {@link parseServerListPayload}.
 * 3. Browser clients receive the list as a JSON array for matchmaking; the
 *    HTTP endpoint wiring itself lands with the relay build in Phase 11.11
 *    (same deferral pattern as OpenIdAuth → Phase 11.12). {@link
 *    ServerDiscovery.getServerListJson} provides the exact JSON payload.
 *
 * Steam Web API rate limiting is handled with exponential backoff: HTTP 429
 * responses are retried up to `maxRetries` times with delays of
 * `baseDelayMs * 2^attempt` (capped at `maxDelayMs`). The sleep function is
 * injectable so tests run instantly without real timers. When no servers are
 * registered for the app, an empty array is returned — never an error.
 *
 * ⚠️ Only servers that registered via GSLT appear in GetServerList output;
 * headless dedicated-server identity is tracked by Phase 10.11.
 */

/** Default Steam Web API base (override per environment). */
export const DEFAULT_STEAM_WEB_API_BASE = 'https://api.steampowered.com';

/** Steam Web API interface path for game server list queries. */
export const GET_SERVER_LIST_PATH = '/IGameServersService/GetServerList/v1/';

/** Machine-readable failure codes for the server discovery flow. */
export enum ServerDiscoveryErrorCode {
  /** A required option or parameter is missing (e.g. no API key). */
  MissingParameter = 'missing-parameter',
  /** Transport failure talking to Steam (network, HTTP error, bad payload). */
  NetworkError = 'network-error',
  /** Steam rate-limited us and every retry was exhausted. */
  RateLimited = 'rate-limited',
  /** The response payload did not match the expected shape. */
  InvalidPayload = 'invalid-payload',
}

/** Error type carrying a machine-readable {@link ServerDiscoveryErrorCode}. */
export class ServerDiscoveryError extends Error {
  readonly code: ServerDiscoveryErrorCode;

  constructor(code: ServerDiscoveryErrorCode, message: string) {
    super(message);
    this.name = 'ServerDiscoveryError';
    this.code = code;
  }
}

/** Minimal fetch surface used by the HTTP client (real `fetch` is assignable). */
export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

/** Injectable sleep used for retry backoff (tests inject an instant fake). */
export type SleepLike = (ms: number) => Promise<void>;

// ---------------------------------------------------------------------------
// Normalized server entries
// ---------------------------------------------------------------------------

/**
 * A normalized server entry for browser matchmaking. `addr` is the raw
 * `ip:port` string Steam returns; `ip`/`port` are parsed out for clients that
 * connect directly via WebSocket to the selected server.
 */
export interface DiscoveredServer {
  /** Raw `ip:port` address as returned by GetServerList. */
  addr: string;
  /** Parsed IP (IPv4 or bracketed IPv6). */
  ip: string;
  /** Parsed port (1-65535). */
  port: number;
  /** Steam app id the server belongs to, when present. */
  appid?: number;
  /** Game directory identifier (e.g. `tf`), when present. */
  gamedir?: string;
}

/** Query parameters for a GetServerList request. */
export interface GetServerListQuery {
  /** Steam app id to list servers for. Required. */
  appid: number;
  /** Maximum number of servers to return (Steam default applies when omitted). */
  limit?: number;
  /**
   * Optional Steam filter string, e.g. `\addr\1.2.3.4:27015`. Filters use
   * Steam's backslash-escaped syntax and are passed through verbatim.
   */
  filter?: string;
}

// ---------------------------------------------------------------------------
// Injection seam — IGameServersService
// ---------------------------------------------------------------------------

/**
 * The `IGameServersService` seam with its single `getServerList` operation.
 * The default implementation is {@link HttpGameServersService}; tests inject a
 * fake. Resolves with the raw parsed JSON payload; rejects with
 * {@link ServerDiscoveryError} on transport failures and rate-limit
 * exhaustion.
 */
export interface IGameServersService {
  getServerList(query: GetServerListQuery): Promise<unknown>;
}

/** Options for {@link HttpGameServersService}. */
export interface HttpGameServersServiceOptions {
  /** Steam Web API key (Publisher Key) — never ship this in browser code. */
  apiKey: string;
  /** API base URL; defaults to {@link DEFAULT_STEAM_WEB_API_BASE}. */
  apiBase?: string;
  /** Injected fetch implementation (defaults to the global `fetch`). */
  fetchImpl?: FetchLike;
  /** Injected sleep for retry backoff (defaults to a real timer). */
  sleepImpl?: SleepLike;
  /** Maximum number of retries after an HTTP 429 (default 3). */
  maxRetries?: number;
  /** First backoff delay in ms; doubles each attempt (default 1000). */
  baseDelayMs?: number;
  /** Upper bound for any single backoff delay in ms (default 30000). */
  maxDelayMs?: number;
}

/** Default sleep: resolves after `ms` milliseconds on a real timer. */
export function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Default `IGameServersService`: GETs `IGameServersService/GetServerList/v1`
 * with the Publisher Key and retries HTTP 429 responses with exponential
 * backoff. The payload is returned unparsed — normalization lives in
 * {@link parseServerListPayload} so the seam stays transport-only.
 */
export class HttpGameServersService implements IGameServersService {
  private readonly options: HttpGameServersServiceOptions;
  private readonly maxRetries: number;
  private readonly baseDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly sleep: SleepLike;

  constructor(options: HttpGameServersServiceOptions) {
    if (!options.apiKey) {
      throw new ServerDiscoveryError(
        ServerDiscoveryErrorCode.MissingParameter,
        'A Steam Web API key (Publisher Key) is required for GetServerList',
      );
    }
    this.options = options;
    this.maxRetries = options.maxRetries ?? 3;
    this.baseDelayMs = options.baseDelayMs ?? 1000;
    this.maxDelayMs = options.maxDelayMs ?? 30000;
    this.sleep = options.sleepImpl ?? defaultSleep;
  }

  async getServerList(query: GetServerListQuery): Promise<unknown> {
    if (!Number.isInteger(query.appid) || query.appid <= 0) {
      throw new ServerDiscoveryError(
        ServerDiscoveryErrorCode.MissingParameter,
        'A positive integer appid is required for GetServerList',
      );
    }
    return this.fetchWithRetry(this.buildUrl(query), 0);
  }

  /**
   * Fetch with bounded exponential-backoff retries on HTTP 429. Recursive
   * rather than looped: depth is capped by `maxRetries`, and sequential
   * retries must await between attempts anyway (no-await-in-loop).
   */
  private async fetchWithRetry(url: string, attempt: number): Promise<unknown> {
    const response = await this.fetchOnce(url);
    if (response.status === 429) {
      if (attempt >= this.maxRetries) {
        throw new ServerDiscoveryError(
          ServerDiscoveryErrorCode.RateLimited,
          `GetServerList was rate limited after ${attempt + 1} attempts`,
        );
      }
      await this.sleep(Math.min(this.baseDelayMs * 2 ** attempt, this.maxDelayMs));
      return this.fetchWithRetry(url, attempt + 1);
    }
    if (!response.ok) {
      throw new ServerDiscoveryError(
        ServerDiscoveryErrorCode.NetworkError,
        `GetServerList returned HTTP ${response.status}`,
      );
    }
    return this.parseBody(await response.text());
  }

  /** Build the fully-qualified GetServerList URL for a query. */
  private buildUrl(query: GetServerListQuery): string {
    const base = this.options.apiBase ?? DEFAULT_STEAM_WEB_API_BASE;
    const params = new URLSearchParams({
      key: this.options.apiKey,
      appid: String(query.appid),
      format: 'json',
    });
    if (query.limit !== undefined) {
      params.set('limit', String(query.limit));
    }
    if (query.filter !== undefined) {
      params.set('filter', query.filter);
    }
    return `${base}${GET_SERVER_LIST_PATH}?${params.toString()}`;
  }

  /** One fetch attempt, wrapped into a typed {@link ServerDiscoveryError}. */
  private async fetchOnce(
    url: string,
  ): Promise<{ ok: boolean; status: number; text(): Promise<string> }> {
    const fetchImpl = this.options.fetchImpl ?? globalThis.fetch;
    if (!fetchImpl) {
      throw new ServerDiscoveryError(
        ServerDiscoveryErrorCode.NetworkError,
        'No fetch implementation available for GetServerList',
      );
    }
    try {
      return await fetchImpl(url);
    } catch (cause) {
      throw new ServerDiscoveryError(
        ServerDiscoveryErrorCode.NetworkError,
        `GetServerList request failed: ${cause instanceof Error ? cause.message : String(cause)}`,
      );
    }
  }

  /** Parse the response body as JSON; malformed bodies are a typed error. */
  private parseBody(body: string): unknown {
    try {
      return JSON.parse(body);
    } catch {
      throw new ServerDiscoveryError(
        ServerDiscoveryErrorCode.NetworkError,
        'GetServerList returned a malformed payload',
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Payload normalization
// ---------------------------------------------------------------------------

/** `addr` must look like `host:port` — greedy host (IPv6-safe), numeric port. */
const ADDR_PATTERN = /^(.+):(\d{1,5})$/;

/**
 * Parse one raw GetServerList entry into a {@link DiscoveredServer}, or null
 * when the entry is missing a usable `addr` or has an out-of-range port.
 */
function toDiscoveredServer(entry: unknown): DiscoveredServer | null {
  if (typeof entry !== 'object' || entry === null) return null;
  const raw = entry as { addr?: unknown; appid?: unknown; gamedir?: unknown };
  if (typeof raw.addr !== 'string') return null;
  const match = ADDR_PATTERN.exec(raw.addr);
  if (!match) return null;
  const port = Number(match[2]);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  const server: DiscoveredServer = { addr: raw.addr, ip: match[1], port };
  if (typeof raw.appid === 'number') server.appid = raw.appid;
  if (typeof raw.gamedir === 'string') server.gamedir = raw.gamedir;
  return server;
}

/**
 * Normalize a raw GetServerList payload into a {@link DiscoveredServer} array.
 *
 * Steam answers with `{ servers: [...] }` (some interfaces wrap payloads in a
 * `response` key — both shapes are accepted defensively). A missing or empty
 * `servers` array means "no servers found" and yields `[]`, never an error.
 * Entries without a usable `addr` are skipped rather than failing the whole
 * list. A payload that is not a JSON object at all (including arrays) is
 * rejected as {@link ServerDiscoveryErrorCode.InvalidPayload}.
 */
export function parseServerListPayload(payload: unknown): DiscoveredServer[] {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new ServerDiscoveryError(
      ServerDiscoveryErrorCode.InvalidPayload,
      'GetServerList payload is not a JSON object',
    );
  }
  const container = payload as { servers?: unknown; response?: { servers?: unknown } };
  // const rawServers = Array.isArray(container.servers)
  //   ? container.servers
  //   : Array.isArray(container.response?.servers)
  //     ? container.response!.servers
  //     : [];
  let rawServers: unknown[] = [];
  if (Array.isArray(container.servers)) {
    rawServers = container.servers;
  } else if (Array.isArray(container.response?.servers)) {
    rawServers = container.response.servers;
  }

  const servers: DiscoveredServer[] = [];
  for (const entry of rawServers) {
    const server = toDiscoveredServer(entry);
    if (server) servers.push(server);
  }
  return servers;
}

// ---------------------------------------------------------------------------
// The discovery façade
// ---------------------------------------------------------------------------

/** Options for {@link ServerDiscovery}. */
export interface ServerDiscoveryOptions {
  /** The IGameServersService seam to query. Required. */
  service: IGameServersService;
}

/**
 * Server discovery façade for browser matchmaking. Wraps an
 * {@link IGameServersService} seam, normalizes payloads, and exposes the
 * JSON-array payload the matchmaking endpoint serves to browser clients
 * (design/implementation_plan.md §2.3: "Returns JSON list of active server
 * IPs/ports to browser clients").
 */
export class ServerDiscovery {
  private readonly options: ServerDiscoveryOptions;

  constructor(options: ServerDiscoveryOptions) {
    if (!options.service) {
      throw new ServerDiscoveryError(
        ServerDiscoveryErrorCode.MissingParameter,
        'An IGameServersService implementation is required',
      );
    }
    this.options = options;
  }

  /**
   * Query Steam and return the normalized list (empty when none found).
   *
   * @throws {ServerDiscoveryError} Propagated from the injected service seam
   * (invalid appid, rate-limit exhaustion, transport failure, bad payload).
   */
  async getServerList(query: GetServerListQuery): Promise<DiscoveredServer[]> {
    const payload = await this.options.service.getServerList(query);
    return parseServerListPayload(payload);
  }

  /**
   * The exact JSON payload the matchmaking HTTP endpoint returns: a JSON
   * array of {@link DiscoveredServer} objects. Endpoint wiring itself lands
   * with the relay build in Phase 11.11.
   */
  async getServerListJson(query: GetServerListQuery): Promise<string> {
    const servers = await this.getServerList(query);
    return JSON.stringify(servers);
  }
}
