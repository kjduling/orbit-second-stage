/**
 * Steam OpenID 2.0 authentication for browser clients (Phase 0.20).
 *
 * Pure TypeScript — no native imports, no hard fetch dependency — following the
 * contract-first pattern established by `SteamworksIntegration.ts` (Phase 0.19)
 * and `RelayServer.ts` (Phase 0.18). The flow (design/implementation_plan.md
 * §2.3 / §4.3, gap analysis decision D009):
 *
 * 1. Browser → Steam OpenID 2.0 (`steamcommunity.com/openid/login`,
 *    `checkid_setup`) — see {@link buildOpenIdLoginUrl}.
 * 2. Steam redirects back with a signed callback; the handler extracts the
 *    verified `SteamID64` from `openid.claimed_id`, enforces the CSRF binding
 *    on `openid.return_to`, rejects stale callbacks, and re-validates the
 *    signature with Steam via `check_authentication` — see
 *    {@link SteamOpenIdAuthenticator.handleCallback}.
 * 3. The server confirms game ownership via `ISteamUser/CheckAppOwnership`
 *    (Publisher Key) before access is granted — see {@link AppOwnershipClient}.
 *
 * Both network legs sit behind small injection seams (`OpenIdVerificationClient`,
 * `AppOwnershipClient`) so the module runs headless in tests; fetch-based
 * defaults ({@link HttpOpenIdVerificationClient}, {@link HttpAppOwnershipClient})
 * are provided for production wiring. The exact CheckAppOwnership response
 * contract is finalized against the live API in Phase 11.12.
 *
 * This is browser-only: Electron clients authenticate with Steamworks.js
 * session tickets instead (Phase 0.19).
 */

/** Steam OpenID 2.0 endpoint that handles both login and check_authentication. */
export const STEAM_OPENID_LOGIN_URL = 'https://steamcommunity.com/openid/login';

/**
 * OpenID 2.0 namespace URI required on every request. The http:// scheme is
 * part of the specification's identifier — it names a namespace, it is never
 * fetched over the network — so the insecure-protocol rule is silenced by
 * design; switching to https would break interop with Steam.
 */
export const STEAM_OPENID_NS = 'http://specs.openid.net/auth/2.0'; // NOSONAR - spec-mandated namespace identifier, not a URL

/**
 * Directed-identity placeholder: Steam picks the user's claimed id. Same
 * spec-mandated http:// namespace as {@link STEAM_OPENID_NS} — never fetched.
 */
export const STEAM_OPENID_IDENTIFIER_SELECT = 'http://specs.openid.net/auth/2.0/identifier_select'; // NOSONAR - spec-mandated namespace identifier, not a URL

/** Prefix of the `openid.claimed_id` Steam returns after a successful login. */
export const STEAM_CLAIMED_ID_PREFIX = 'https://steamcommunity.com/openid/id/';

/** Default Steam Web API base for CheckAppOwnership (override per environment). */
export const DEFAULT_STEAM_WEB_API_BASE = 'https://api.steampowered.com';

/** Machine-readable failure codes for the OpenID auth flow. */
export enum OpenIdAuthErrorCode {
  /** A required callback parameter is missing or empty. */
  MissingParameter = 'missing-parameter',
  /** `openid.claimed_id` is not a Steam claimed id (forged or malformed). */
  InvalidClaimedId = 'invalid-claimed-id',
  /** `openid.return_to` does not match the URL issued with the login request. */
  ReturnToMismatch = 'return-to-mismatch',
  /** The callback realm does not match the expected relying-party realm. */
  RealmMismatch = 'realm-mismatch',
  /** The callback is stale (response_nonce timestamp too old or unparseable). */
  ExpiredCallback = 'expired-callback',
  /** Steam's check_authentication rejected the signature. */
  InvalidSignature = 'invalid-signature',
  /** The verified user does not own the game — access denied. */
  AppNotOwned = 'app-not-owned',
  /** Transport failure talking to Steam (network, HTTP error, bad payload). */
  NetworkError = 'network-error',
}

/** Error type carrying a machine-readable {@link OpenIdAuthErrorCode}. */
export class OpenIdAuthError extends Error {
  readonly code: OpenIdAuthErrorCode;

  constructor(code: OpenIdAuthErrorCode, message: string) {
    super(message);
    this.name = 'OpenIdAuthError';
    this.code = code;
  }
}

/** Raw Steam OpenID callback parameters (query-string keys → values). */
export type SteamOpenIdCallbackParams = Record<string, string>;

// ---------------------------------------------------------------------------
// Step 1 — login redirect
// ---------------------------------------------------------------------------

/** Options for the OpenID `checkid_setup` login request. */
export interface OpenIdLoginOptions {
  /** Callback URL Steam redirects back to after login; must be reachable by the browser. */
  returnTo: string;
  /** Optional relying-party realm; included as `openid.realm` when set. */
  realm?: string;
}

/**
 * Build the Steam OpenID 2.0 login URL for a browser redirect. Pure function —
 * no navigation side effects, so callers (and tests) control where the browser goes.
 */
export function buildOpenIdLoginUrl(options: OpenIdLoginOptions): string {
  if (!options.returnTo) {
    throw new OpenIdAuthError(
      OpenIdAuthErrorCode.MissingParameter,
      'returnTo is required to build an OpenID login URL',
    );
  }
  const params = new URLSearchParams({
    'openid.ns': STEAM_OPENID_NS,
    'openid.mode': 'checkid_setup',
    'openid.identity': STEAM_OPENID_IDENTIFIER_SELECT,
    'openid.claimed_id': STEAM_OPENID_IDENTIFIER_SELECT,
    'openid.return_to': options.returnTo,
  });
  if (options.realm) {
    params.set('openid.realm', options.realm);
  }
  return `${STEAM_OPENID_LOGIN_URL}?${params.toString()}`;
}

// ---------------------------------------------------------------------------
// Step 2 — callback parsing and verification-field reconstruction
// ---------------------------------------------------------------------------

/** SteamID64 is a decimal string (typically 17 digits, up to uint64 range). */
const STEAM_ID_PATTERN = /^\d{1,20}$/;

/**
 * Extract the verified SteamID64 from a claimed id. Returns null for anything
 * that is not exactly `https://steamcommunity.com/openid/id/<digits>` —
 * http, lookalike hosts, and non-numeric ids are all rejected.
 */
export function extractSteamIdFromClaimedId(claimedId: string): string | null {
  if (typeof claimedId !== 'string' || !claimedId.startsWith(STEAM_CLAIMED_ID_PREFIX)) {
    return null;
  }
  const id = claimedId.slice(STEAM_CLAIMED_ID_PREFIX.length).trim();
  return STEAM_ID_PATTERN.test(id) ? id : null;
}

/** Throw a typed error when a callback parameter is missing or empty. */
function requireParam(params: SteamOpenIdCallbackParams, name: string): string {
  const value = params[name];
  if (value === undefined || value === '') {
    throw new OpenIdAuthError(
      OpenIdAuthErrorCode.MissingParameter,
      `Steam OpenID callback is missing ${name}`,
    );
  }
  return value;
}

/**
 * Reconstruct the signed field set for a `check_authentication` request.
 *
 * Steam lists the signed fields in `openid.signed` (comma-separated names
 * without the `openid.` prefix). Per the OpenID 2.0 spec the token `op`
 * expands to every `openid.op_*` field present. The result carries
 * `openid.mode=check_authentication` and is ready to POST back to Steam.
 */
export function buildVerificationFields(
  callbackParams: SteamOpenIdCallbackParams,
): Record<string, string> {
  const signed = requireParam(callbackParams, 'openid.signed');
  const fields: Record<string, string> = {};
  for (const token of signed.split(',')) {
    const name = token.trim();
    if (!name) continue;
    if (name === 'op') {
      // Spec shorthand: every op.* field that was signed as a group.
      for (const [key, value] of Object.entries(callbackParams)) {
        if (key.startsWith('openid.op_')) fields[key] = value;
      }
      continue;
    }
    const key = `openid.${name}`;
    if (key in callbackParams) fields[key] = callbackParams[key];
  }
  fields['openid.mode'] = 'check_authentication';
  return fields;
}

/**
 * Parse a `check_authentication` response body. Steam answers with
 * newline-delimited `key:value` lines, e.g.
 * `ns:http://specs.openid.net/auth/2.0\nis_valid:true\n`.
 *
 * Parsed line-by-line with an exact comparison instead of a regex: linear-time
 * on hostile input (no backtracking) and strict about the one field that gates
 * access. trim() also makes it CRLF-tolerant.
 */
export function parseCheckAuthenticationResponse(body: string): boolean {
  return body.split('\n').some((line) => line.trim().toLowerCase() === 'is_valid:true');
}

/**
 * Freshness check for a callback. Steam's `openid.response_nonce` begins with
 * an ISO-8601 UTC timestamp (e.g. `2026-12-12T19:08:57Z+61137`). Returns true
 * when the nonce is recent enough; unparseable nonces fail closed so a stale
 * or forged callback can never slip through when expiry checking is enabled.
 */
export function isNonceFresh(nonce: string, maxAgeMs: number, nowMs: number): boolean {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})Z/.exec(nonce);
  if (!match) return false;
  const timestampMs = Date.parse(`${match[1]}Z`);
  if (!Number.isFinite(timestampMs)) return false;
  const ageMs = nowMs - timestampMs;
  return ageMs >= 0 && ageMs <= maxAgeMs;
}

// ---------------------------------------------------------------------------
// Injection seams
// ---------------------------------------------------------------------------

/**
 * Validates the reconstructed signed fields with Steam
 * (`check_authentication`). The default implementation is
 * {@link HttpOpenIdVerificationClient}; tests inject a fake.
 */
export interface OpenIdVerificationClient {
  checkAuthentication(fields: Record<string, string>): Promise<boolean>;
}

/**
 * Confirms game ownership via `ISteamUser/CheckAppOwnership` (Publisher Key).
 * The default implementation is {@link HttpAppOwnershipClient}; tests inject a
 * fake. Rejects with {@link OpenIdAuthError} on transport failures.
 */
export interface AppOwnershipClient {
  checkAppOwnership(steamId64: string, appId: number): Promise<boolean>;
}

/** Minimal fetch surface used by the HTTP clients (real `fetch` is assignable). */
export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

/** Options for {@link HttpOpenIdVerificationClient}. */
export interface HttpOpenIdVerificationOptions {
  /** Endpoint to POST check_authentication to; defaults to Steam's login URL. */
  loginUrl?: string;
  /** Injected fetch implementation (defaults to the global `fetch`). */
  fetchImpl?: FetchLike;
}

/** Default verification client: POSTs the signed fields to Steam and reads `is_valid`. */
export class HttpOpenIdVerificationClient implements OpenIdVerificationClient {
  private readonly options: HttpOpenIdVerificationOptions;

  constructor(options: HttpOpenIdVerificationOptions = {}) {
    this.options = options;
  }

  /**
   * POSTs the signed fields to Steam and resolves with `is_valid`.
   *
   * @throws {OpenIdAuthError} {@link OpenIdAuthErrorCode.NetworkError} when no
   * fetch implementation is available, the request fails, or Steam returns a
   * non-2xx status.
   */
  async checkAuthentication(fields: Record<string, string>): Promise<boolean> {
    const url = this.options.loginUrl ?? STEAM_OPENID_LOGIN_URL;
    const fetchImpl = this.options.fetchImpl ?? globalThis.fetch;
    if (!fetchImpl) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.NetworkError,
        'No fetch implementation available for check_authentication',
      );
    }
    let response: { ok: boolean; status: number; text(): Promise<string> };
    try {
      response = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(fields).toString(),
      });
    } catch (cause) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.NetworkError,
        `check_authentication request failed: ${cause instanceof Error ? cause.message : String(cause)}`,
      );
    }
    if (!response.ok) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.NetworkError,
        `check_authentication returned HTTP ${response.status}`,
      );
    }
    return parseCheckAuthenticationResponse(await response.text());
  }
}

/** Options for {@link HttpAppOwnershipClient}. */
export interface HttpAppOwnershipOptions {
  /** Steam Web API key (Publisher Key) — never ship this in browser code. */
  apiKey: string;
  /** API base URL; defaults to {@link DEFAULT_STEAM_WEB_API_BASE}. */
  apiBase?: string;
  /** Injected fetch implementation (defaults to the global `fetch`). */
  fetchImpl?: FetchLike;
}

/**
 * Default ownership client: GETs `ISteamUser/CheckAppOwnership/v1` with the
 * Publisher Key. The response is parsed defensively (`response.owned`, or a
 * `response.players[]` entry matching the app id); the exact contract is
 * confirmed against the live API when Phase 11.12 wires production auth.
 */
export class HttpAppOwnershipClient implements AppOwnershipClient {
  private readonly options: HttpAppOwnershipOptions;

  constructor(options: HttpAppOwnershipOptions) {
    this.options = options;
  }

  /**
   * GETs `ISteamUser/CheckAppOwnership/v1` and defensively parses the payload.
   *
   * @throws {OpenIdAuthError} {@link OpenIdAuthErrorCode.NetworkError} when no
   * fetch implementation is available, the request fails, or the payload is
   * malformed.
   */
  async checkAppOwnership(steamId64: string, appId: number): Promise<boolean> {
    const base = this.options.apiBase ?? DEFAULT_STEAM_WEB_API_BASE;
    const query = new URLSearchParams({
      key: this.options.apiKey,
      steamid: steamId64,
      appid: String(appId),
      format: 'json',
    });
    const url = `${base}/ISteamUser/CheckAppOwnership/v1/?${query.toString()}`;
    const fetchImpl = this.options.fetchImpl ?? globalThis.fetch;
    if (!fetchImpl) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.NetworkError,
        'No fetch implementation available for CheckAppOwnership',
      );
    }
    let response: { ok: boolean; status: number; text(): Promise<string> };
    try {
      response = await fetchImpl(url);
    } catch (cause) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.NetworkError,
        `CheckAppOwnership request failed: ${cause instanceof Error ? cause.message : String(cause)}`,
      );
    }
    if (!response.ok) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.NetworkError,
        `CheckAppOwnership returned HTTP ${response.status}`,
      );
    }
    const body = await response.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(body);
    } catch {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.NetworkError,
        'CheckAppOwnership returned a malformed payload',
      );
    }
    return parseOwnershipResponse(parsed, appId);
  }
}

/** Defensive parse of a CheckAppOwnership payload; anything unexpected means "not owned". */
function parseOwnershipResponse(payload: unknown, appId: number): boolean {
  if (typeof payload !== 'object' || payload === null) return false;
  const response = (payload as { response?: unknown }).response;
  if (typeof response !== 'object' || response === null) return false;
  const container = response as {
    owned?: unknown;
    players?: Array<{ appid?: unknown; owned?: unknown }>;
  };
  if (typeof container.owned === 'boolean') return container.owned;
  const player = Array.isArray(container.players)
    ? container.players.find(
        (entry) =>
          entry &&
          (entry.appid === undefined || Number(entry.appid) === appId) &&
          entry.owned === true,
      )
    : undefined;
  return player !== undefined;
}

// ---------------------------------------------------------------------------
// Step 3 — the authenticator
// ---------------------------------------------------------------------------

/** Options for {@link SteamOpenIdAuthenticator}. */
export interface SteamOpenIdAuthenticatorOptions {
  /** Signature validator (check_authentication). Required. */
  verification: OpenIdVerificationClient;
  /** Ownership gate; when set, `appId` must also be set and access is denied unless owned. */
  ownership?: AppOwnershipClient;
  /** App id whose ownership is confirmed (required when `ownership` is set). */
  appId?: number;
  /**
   * Reject callbacks whose `openid.response_nonce` timestamp is older than this
   * many milliseconds (replay/stale-callback defense). 0 or omitted disables
   * the freshness check.
   */
  maxCallbackAgeMs?: number;
}

/** Outcome of a successful callback verification. */
export interface SteamAuthResult {
  /** The SteamID64 Steam vouched for via OpenID 2.0. */
  steamId64: string;
  /** True when an ownership gate ran and confirmed the game is owned. */
  appOwnershipChecked: boolean;
}

/**
 * Expectations bound to the original login request. The caller (server session)
 * is responsible for remembering what it issued; supplying these turns the
 * callback handler into a CSRF-safe verifier.
 */
export interface HandleCallbackExpectations {
  /** The exact `openid.return_to` value issued with the login request. */
  returnTo?: string;
  /** The realm issued with the login request, when one was set. */
  realm?: string;
}

/**
 * Steam OpenID 2.0 callback handler for browser clients.
 *
 * `handleCallback` walks the full verification chain and throws a typed
 * {@link OpenIdAuthError} on any failure — invalid claimed ids, CSRF
 * mismatches, stale callbacks, bad signatures, and unowned apps are all
 * rejected gracefully instead of crashing or silently passing.
 */
export class SteamOpenIdAuthenticator {
  private readonly options: SteamOpenIdAuthenticatorOptions;

  constructor(options: SteamOpenIdAuthenticatorOptions) {
    if (!options.verification) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.MissingParameter,
        'A verification client is required',
      );
    }
    if (options.ownership && options.appId === undefined) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.MissingParameter,
        'appId is required when an ownership client is configured',
      );
    }
    this.options = options;
  }

  /** Convenience passthrough to {@link buildOpenIdLoginUrl}. */
  buildLoginUrl(options: OpenIdLoginOptions): string {
    return buildOpenIdLoginUrl(options);
  }

  /**
   * Verify a Steam OpenID callback and (when configured) confirm app ownership.
   * Resolves with the verified {@link SteamAuthResult} or throws an
   * {@link OpenIdAuthError}. Each verification step lives in its own private
   * method so this reads as the flow's outline and stays well under the
   * cognitive-complexity budget.
   */
  async handleCallback(
    callbackParams: SteamOpenIdCallbackParams,
    expected: HandleCallbackExpectations = {},
  ): Promise<SteamAuthResult> {
    const steamId64 = this.verifyIdentity(callbackParams);
    this.enforceCsrfBinding(callbackParams, expected);
    this.enforceFreshness(callbackParams);
    await this.verifySignature(callbackParams);
    const appOwnershipChecked = await this.confirmOwnership(steamId64);
    return { steamId64, appOwnershipChecked };
  }

  /** Step 1: the claimed id must be a well-formed Steam id — this is the identity. */
  private verifyIdentity(callbackParams: SteamOpenIdCallbackParams): string {
    const claimedId = requireParam(callbackParams, 'openid.claimed_id');
    const steamId64 = extractSteamIdFromClaimedId(claimedId);
    if (!steamId64) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.InvalidClaimedId,
        `openid.claimed_id is not a valid Steam claimed id: ${claimedId}`,
      );
    }
    return steamId64;
  }

  /**
   * Steps 2-3: CSRF binding. The callback must land on the URL we issued the
   * login from; the realm is enforced only when both sides are present (Steam
   * does not always echo openid.realm back).
   */
  private enforceCsrfBinding(
    callbackParams: SteamOpenIdCallbackParams,
    expected: HandleCallbackExpectations,
  ): void {
    if (expected.returnTo !== undefined) {
      const returnTo = requireParam(callbackParams, 'openid.return_to');
      if (returnTo !== expected.returnTo) {
        throw new OpenIdAuthError(
          OpenIdAuthErrorCode.ReturnToMismatch,
          'openid.return_to does not match the login request',
        );
      }
    }
    if (expected.realm !== undefined) {
      const realm = callbackParams['openid.realm'];
      if (realm !== undefined && realm !== expected.realm) {
        throw new OpenIdAuthError(
          OpenIdAuthErrorCode.RealmMismatch,
          'openid.realm does not match the login request',
        );
      }
    }
  }

  /** Step 4: stale-callback defense via response_nonce (fail closed when enabled). */
  private enforceFreshness(callbackParams: SteamOpenIdCallbackParams): void {
    const maxAgeMs = this.options.maxCallbackAgeMs ?? 0;
    if (maxAgeMs <= 0) return;
    const nonce = requireParam(callbackParams, 'openid.response_nonce');
    if (!isNonceFresh(nonce, maxAgeMs, Date.now())) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.ExpiredCallback,
        'Steam OpenID callback is stale or its response_nonce is unparseable',
      );
    }
  }

  /** Step 5: signature re-validation with Steam via the injected verification seam. */
  private async verifySignature(callbackParams: SteamOpenIdCallbackParams): Promise<void> {
    const fields = buildVerificationFields(callbackParams);
    const isValid = await this.options.verification.checkAuthentication(fields);
    if (!isValid) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.InvalidSignature,
        'Steam check_authentication rejected the callback signature',
      );
    }
  }

  /** Step 6: ownership gate — verified identity is necessary but not sufficient. */
  private async confirmOwnership(steamId64: string): Promise<boolean> {
    const { ownership, appId } = this.options;
    if (!ownership || appId === undefined) return false;
    const owned = await ownership.checkAppOwnership(steamId64, appId);
    if (!owned) {
      throw new OpenIdAuthError(
        OpenIdAuthErrorCode.AppNotOwned,
        `SteamID64 ${steamId64} does not own app ${appId} — access denied`,
      );
    }
    return true;
  }
}

/**
 * Relay peer id for an OpenID-verified browser client. Feeds the explicit-id
 * seam in `RelayServer.ts` (`assignPeerId`), so a verified SteamID64 becomes
 * the peer's stable identity on the WebSocket leg.
 */
export function toVerifiedPeerId(steamId64: string): string {
  return `steam:${steamId64}`;
}
