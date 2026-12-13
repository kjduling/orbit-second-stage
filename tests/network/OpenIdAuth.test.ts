import { describe, it, expect } from 'vitest';
import type {
  AppOwnershipClient,
  FetchLike,
  OpenIdVerificationClient,
  SteamOpenIdCallbackParams,
} from '../../src/network/OpenIdAuth';
import {
  STEAM_OPENID_LOGIN_URL,
  STEAM_OPENID_NS,
  STEAM_OPENID_IDENTIFIER_SELECT,
  STEAM_CLAIMED_ID_PREFIX,
  DEFAULT_STEAM_WEB_API_BASE,
  OpenIdAuthErrorCode,
  OpenIdAuthError,
  buildOpenIdLoginUrl,
  extractSteamIdFromClaimedId,
  buildVerificationFields,
  parseCheckAuthenticationResponse,
  isNonceFresh,
  HttpOpenIdVerificationClient,
  HttpAppOwnershipClient,
  SteamOpenIdAuthenticator,
  toVerifiedPeerId,
} from '../../src/network/OpenIdAuth';

// ---------------------------------------------------------------------------
// Fixtures & fakes
// ---------------------------------------------------------------------------

const STEAM_ID = '76561198199410554';
const RETURN_TO = 'https://orbit.example.com/auth/steam/callback';
const CLAIMED_ID = `${STEAM_CLAIMED_ID_PREFIX}${STEAM_ID}`;

/** A realistic Steam OpenID callback parameter set (signed fields included). */
function validCallback(
  overrides: Partial<SteamOpenIdCallbackParams> = {},
): SteamOpenIdCallbackParams {
  return {
    'openid.ns': STEAM_OPENID_NS,
    'openid.op_endpoint': STEAM_OPENID_LOGIN_URL,
    'openid.claimed_id': CLAIMED_ID,
    'openid.identity': CLAIMED_ID,
    'openid.return_to': RETURN_TO,
    'openid.response_nonce': `${new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')}+12345`,
    'openid.assoc_handle': 'AFHJkGAAZ',
    'openid.sig': 'fake-signature',
    'openid.signed': 'op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle',
    ...overrides,
  };
}

class FakeVerificationClient implements OpenIdVerificationClient {
  readonly calls: Array<Record<string, string>> = [];
  constructor(private readonly isValid: boolean = true) {}

  async checkAuthentication(fields: Record<string, string>): Promise<boolean> {
    this.calls.push(fields);
    return this.isValid;
  }
}

class FakeOwnershipClient implements AppOwnershipClient {
  readonly calls: Array<{ steamId64: string; appId: number }> = [];
  constructor(private readonly owned: boolean = true) {}

  async checkAppOwnership(steamId64: string, appId: number): Promise<boolean> {
    this.calls.push({ steamId64, appId });
    return this.owned;
  }
}

/** Fetch stub that records calls and returns a canned response (or throws). */
function fakeFetch(result: { body?: string; ok?: boolean; status?: number } | Error): FetchLike & {
  calls: Array<{
    url: string;
    init?: { method?: string; headers?: Record<string, string>; body?: string };
  }>;
} {
  const calls: Array<{
    url: string;
    init?: { method?: string; headers?: Record<string, string>; body?: string };
  }> = [];
  const fn = async (
    url: string,
    init?: { method?: string; headers?: Record<string, string>; body?: string },
  ): Promise<{ ok: boolean; status: number; text(): Promise<string> }> => {
    calls.push({ url, init });
    if (result instanceof Error) throw result;
    return {
      ok: result.ok ?? true,
      status: result.status ?? 200,
      text: async () => result.body ?? '',
    };
  };
  return Object.assign(fn, { calls });
}

/** Capture an OpenIdAuthError thrown by an async call. */
async function captureError(promise: Promise<unknown>): Promise<OpenIdAuthError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(OpenIdAuthError);
    return error as OpenIdAuthError;
  }
  throw new Error('Expected the call to reject with an OpenIdAuthError');
}

// ---------------------------------------------------------------------------
// Step 1 — login redirect
// ---------------------------------------------------------------------------

describe('buildOpenIdLoginUrl', () => {
  it('builds a checkid_setup URL with all required OpenID parameters', () => {
    const url = new URL(buildOpenIdLoginUrl({ returnTo: RETURN_TO }));
    expect(url.origin + url.pathname).toBe(STEAM_OPENID_LOGIN_URL);
    expect(url.searchParams.get('openid.ns')).toBe(STEAM_OPENID_NS);
    expect(url.searchParams.get('openid.mode')).toBe('checkid_setup');
    expect(url.searchParams.get('openid.identity')).toBe(STEAM_OPENID_IDENTIFIER_SELECT);
    expect(url.searchParams.get('openid.claimed_id')).toBe(STEAM_OPENID_IDENTIFIER_SELECT);
    expect(url.searchParams.get('openid.return_to')).toBe(RETURN_TO);
    expect(url.searchParams.has('openid.realm')).toBe(false);
  });

  it('includes openid.realm when a realm is supplied', () => {
    const url = new URL(
      buildOpenIdLoginUrl({ returnTo: RETURN_TO, realm: 'https://orbit.example.com/' }),
    );
    expect(url.searchParams.get('openid.realm')).toBe('https://orbit.example.com/');
  });

  it('rejects a missing returnTo with a typed error', async () => {
    const error = await captureError(
      Promise.resolve().then(() => buildOpenIdLoginUrl({ returnTo: '' })),
    );
    expect(error.code).toBe(OpenIdAuthErrorCode.MissingParameter);
  });
});

// ---------------------------------------------------------------------------
// Step 2 — claimed id extraction
// ---------------------------------------------------------------------------

describe('extractSteamIdFromClaimedId', () => {
  it('extracts the SteamID64 from a valid claimed id', () => {
    expect(extractSteamIdFromClaimedId(CLAIMED_ID)).toBe(STEAM_ID);
  });

  it.each([
    ['http scheme is rejected', `http://steamcommunity.com/openid/id/${STEAM_ID}`],
    ['lookalike host is rejected', 'https://steamcommunity.com.evil.example/openid/id/123'],
    ['non-numeric id is rejected', `${STEAM_CLAIMED_ID_PREFIX}not-a-number`],
    ['empty id is rejected', STEAM_CLAIMED_ID_PREFIX],
    ['unrelated url is rejected', 'https://example.com/openid/id/123'],
  ])('sad path: %s', (_label, claimedId) => {
    expect(extractSteamIdFromClaimedId(claimedId)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Step 2 — verification-field reconstruction & response parsing
// ---------------------------------------------------------------------------

describe('buildVerificationFields', () => {
  it('maps every signed field and appends check_authentication mode', () => {
    const fields = buildVerificationFields(validCallback());
    expect(fields['openid.op_endpoint']).toBe(STEAM_OPENID_LOGIN_URL);
    expect(fields['openid.claimed_id']).toBe(CLAIMED_ID);
    expect(fields['openid.return_to']).toBe(RETURN_TO);
    expect(fields['openid.mode']).toBe('check_authentication');
    // Unsigned fields must not leak into the verification request.
    expect(fields['openid.sig']).toBeUndefined();
  });

  it('expands the "op" shorthand to every openid.op_* field', () => {
    const fields = buildVerificationFields(validCallback({ 'openid.signed': 'op,claimed_id' }));
    expect(fields['openid.op_endpoint']).toBe(STEAM_OPENID_LOGIN_URL);
    expect(fields['openid.claimed_id']).toBe(CLAIMED_ID);
  });

  it('rejects a callback with no signed list', async () => {
    const params = validCallback();
    delete params['openid.signed'];
    const error = await captureError(Promise.resolve().then(() => buildVerificationFields(params)));
    expect(error.code).toBe(OpenIdAuthErrorCode.MissingParameter);
  });
});

describe('parseCheckAuthenticationResponse', () => {
  it('accepts a valid Steam response body', () => {
    expect(parseCheckAuthenticationResponse(`ns:${STEAM_OPENID_NS}\nis_valid:true\n`)).toBe(true);
  });

  it.each([
    ['is_valid:false', 'ns:http://specs.openid.net/auth/2.0\nis_valid:false\n'],
    ['empty body', ''],
    ['unrelated body', 'ns:http://specs.openid.net/auth/2.0\n'],
  ])('rejects %s', (_label, body) => {
    expect(parseCheckAuthenticationResponse(body)).toBe(false);
  });
});

describe('isNonceFresh', () => {
  const now = Date.parse('2026-12-12T19:08:57Z');

  it('accepts a nonce from moments ago', () => {
    expect(isNonceFresh('2026-12-12T19:08:50Z+1', 30_000, now)).toBe(true);
  });

  it('rejects a nonce older than the max age', () => {
    expect(isNonceFresh('2026-12-12T18:00:00Z+1', 30_000, now)).toBe(false);
  });

  it('fails closed on an unparseable nonce', () => {
    expect(isNonceFresh('garbage', 30_000, now)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// HTTP clients (injected fetch)
// ---------------------------------------------------------------------------

describe('HttpOpenIdVerificationClient', () => {
  it('POSTs the fields form-encoded and reads is_valid:true', async () => {
    const fetchImpl = fakeFetch({ body: `ns:${STEAM_OPENID_NS}\nis_valid:true\n` });
    const client = new HttpOpenIdVerificationClient({ fetchImpl });
    const result = await client.checkAuthentication({ 'openid.mode': 'check_authentication' });
    expect(result).toBe(true);
    expect(fetchImpl.calls).toHaveLength(1);
    expect(fetchImpl.calls[0].url).toBe(STEAM_OPENID_LOGIN_URL);
    expect(fetchImpl.calls[0].init?.method).toBe('POST');
    expect(fetchImpl.calls[0].init?.body).toContain('openid.mode=check_authentication');
  });

  it('returns false when Steam says is_valid:false', async () => {
    const client = new HttpOpenIdVerificationClient({
      fetchImpl: fakeFetch({ body: 'is_valid:false\n' }),
    });
    await expect(client.checkAuthentication({})).resolves.toBe(false);
  });

  it('wraps an HTTP error status in a typed NetworkError', async () => {
    const client = new HttpOpenIdVerificationClient({
      fetchImpl: fakeFetch({ ok: false, status: 503 }),
    });
    const error = await captureError(client.checkAuthentication({}));
    expect(error.code).toBe(OpenIdAuthErrorCode.NetworkError);
    expect(error.message).toContain('503');
  });

  it('wraps a transport failure in a typed NetworkError', async () => {
    const client = new HttpOpenIdVerificationClient({
      fetchImpl: fakeFetch(new Error('socket hang up')),
    });
    const error = await captureError(client.checkAuthentication({}));
    expect(error.code).toBe(OpenIdAuthErrorCode.NetworkError);
    expect(error.message).toContain('socket hang up');
  });
});

describe('HttpAppOwnershipClient', () => {
  it('GETs CheckAppOwnership with the publisher key and parses response.owned', async () => {
    const fetchImpl = fakeFetch({ body: JSON.stringify({ response: { owned: true } }) });
    const client = new HttpAppOwnershipClient({ apiKey: 'KEY123', fetchImpl });
    await expect(client.checkAppOwnership(STEAM_ID, 480)).resolves.toBe(true);
    const url = new URL(fetchImpl.calls[0].url);
    expect(url.origin + url.pathname).toBe(
      `${DEFAULT_STEAM_WEB_API_BASE}/ISteamUser/CheckAppOwnership/v1/`,
    );
    expect(url.searchParams.get('key')).toBe('KEY123');
    expect(url.searchParams.get('steamid')).toBe(STEAM_ID);
    expect(url.searchParams.get('appid')).toBe('480');
  });

  it('parses a players-array response matching the app id', async () => {
    const fetchImpl = fakeFetch({
      body: JSON.stringify({ response: { players: [{ appid: 480, owned: true }] } }),
    });
    const client = new HttpAppOwnershipClient({ apiKey: 'KEY123', fetchImpl });
    await expect(client.checkAppOwnership(STEAM_ID, 480)).resolves.toBe(true);
  });

  it('reports not-owned for a mismatched player entry or empty payload', async () => {
    const mismatched = new HttpAppOwnershipClient({
      apiKey: 'KEY123',
      fetchImpl: fakeFetch({
        body: JSON.stringify({ response: { players: [{ appid: 999, owned: true }] } }),
      }),
    });
    await expect(mismatched.checkAppOwnership(STEAM_ID, 480)).resolves.toBe(false);

    const empty = new HttpAppOwnershipClient({
      apiKey: 'KEY123',
      fetchImpl: fakeFetch({ body: JSON.stringify({ response: {} }) }),
    });
    await expect(empty.checkAppOwnership(STEAM_ID, 480)).resolves.toBe(false);
  });

  it('wraps malformed JSON and HTTP failures in typed NetworkErrors', async () => {
    const malformed = new HttpAppOwnershipClient({
      apiKey: 'KEY123',
      fetchImpl: fakeFetch({ body: 'not json' }),
    });
    const error1 = await captureError(malformed.checkAppOwnership(STEAM_ID, 480));
    expect(error1.code).toBe(OpenIdAuthErrorCode.NetworkError);

    const httpFail = new HttpAppOwnershipClient({
      apiKey: 'KEY123',
      fetchImpl: fakeFetch({ ok: false, status: 500 }),
    });
    const error2 = await captureError(httpFail.checkAppOwnership(STEAM_ID, 480));
    expect(error2.code).toBe(OpenIdAuthErrorCode.NetworkError);
  });
});

// ---------------------------------------------------------------------------
// Step 3 — the authenticator (happy + sad paths)
// ---------------------------------------------------------------------------

describe('SteamOpenIdAuthenticator', () => {
  it('rejects construction without a verification client', async () => {
    const error = await captureError(
      Promise.resolve().then(() => new SteamOpenIdAuthenticator({} as never)),
    );
    expect(error.code).toBe(OpenIdAuthErrorCode.MissingParameter);
  });

  it('rejects construction with an ownership client but no appId', async () => {
    const error = await captureError(
      Promise.resolve().then(
        () =>
          new SteamOpenIdAuthenticator({
            verification: new FakeVerificationClient(),
            ownership: new FakeOwnershipClient(),
          }),
      ),
    );
    expect(error.code).toBe(OpenIdAuthErrorCode.MissingParameter);
  });

  it('happy path: valid callback resolves with the verified SteamID64', async () => {
    const verification = new FakeVerificationClient(true);
    const auth = new SteamOpenIdAuthenticator({ verification });
    const result = await auth.handleCallback(validCallback(), { returnTo: RETURN_TO });
    expect(result.steamId64).toBe(STEAM_ID);
    expect(result.appOwnershipChecked).toBe(false);
    // The reconstructed fields handed to the verification seam carry the mode.
    expect(verification.calls[0]['openid.mode']).toBe('check_authentication');
  });

  it('happy path: CheckAppOwnership confirms game ownership', async () => {
    const ownership = new FakeOwnershipClient(true);
    const auth = new SteamOpenIdAuthenticator({
      verification: new FakeVerificationClient(true),
      ownership,
      appId: 480,
    });
    const result = await auth.handleCallback(validCallback(), { returnTo: RETURN_TO });
    expect(result).toEqual({ steamId64: STEAM_ID, appOwnershipChecked: true });
    expect(ownership.calls).toEqual([{ steamId64: STEAM_ID, appId: 480 }]);
  });

  it('sad path: invalid OpenID token (forged claimed id) is rejected', async () => {
    const verification = new FakeVerificationClient(true);
    const auth = new SteamOpenIdAuthenticator({ verification });
    const error = await captureError(
      auth.handleCallback(validCallback({ 'openid.claimed_id': 'https://evil.example/id/1' }), {
        returnTo: RETURN_TO,
      }),
    );
    expect(error.code).toBe(OpenIdAuthErrorCode.InvalidClaimedId);
    // Rejected before ever burning a verification round-trip.
    expect(verification.calls).toHaveLength(0);
  });

  it('sad path: missing claimed_id is rejected', async () => {
    const auth = new SteamOpenIdAuthenticator({ verification: new FakeVerificationClient() });
    const params = validCallback();
    delete params['openid.claimed_id'];
    const error = await captureError(auth.handleCallback(params));
    expect(error.code).toBe(OpenIdAuthErrorCode.MissingParameter);
  });

  it('sad path: return_to mismatch (CSRF) is rejected', async () => {
    const auth = new SteamOpenIdAuthenticator({ verification: new FakeVerificationClient() });
    const error = await captureError(
      auth.handleCallback(validCallback(), { returnTo: 'https://evil.example/callback' }),
    );
    expect(error.code).toBe(OpenIdAuthErrorCode.ReturnToMismatch);
  });

  it('sad path: realm mismatch is rejected', async () => {
    const auth = new SteamOpenIdAuthenticator({ verification: new FakeVerificationClient() });
    const error = await captureError(
      auth.handleCallback(validCallback({ 'openid.realm': 'https://other.example/' }), {
        realm: 'https://orbit.example.com/',
      }),
    );
    expect(error.code).toBe(OpenIdAuthErrorCode.RealmMismatch);
  });

  it('sad path: expired (stale) callback is rejected when expiry checking is on', async () => {
    const auth = new SteamOpenIdAuthenticator({
      verification: new FakeVerificationClient(true),
      maxCallbackAgeMs: 60_000,
    });
    const stale = validCallback({ 'openid.response_nonce': '2020-01-01T00:00:00Z+1' });
    const error = await captureError(auth.handleCallback(stale, { returnTo: RETURN_TO }));
    expect(error.code).toBe(OpenIdAuthErrorCode.ExpiredCallback);
  });

  it('sad path: invalid signature from check_authentication is rejected', async () => {
    const auth = new SteamOpenIdAuthenticator({ verification: new FakeVerificationClient(false) });
    const error = await captureError(auth.handleCallback(validCallback(), { returnTo: RETURN_TO }));
    expect(error.code).toBe(OpenIdAuthErrorCode.InvalidSignature);
  });

  it('sad path: app not owned denies access after a valid signature', async () => {
    const auth = new SteamOpenIdAuthenticator({
      verification: new FakeVerificationClient(true),
      ownership: new FakeOwnershipClient(false),
      appId: 480,
    });
    const error = await captureError(auth.handleCallback(validCallback(), { returnTo: RETURN_TO }));
    expect(error.code).toBe(OpenIdAuthErrorCode.AppNotOwned);
  });

  it('buildLoginUrl passthrough produces the same URL as the standalone builder', () => {
    const auth = new SteamOpenIdAuthenticator({ verification: new FakeVerificationClient() });
    expect(auth.buildLoginUrl({ returnTo: RETURN_TO })).toBe(
      buildOpenIdLoginUrl({ returnTo: RETURN_TO }),
    );
  });
});

describe('toVerifiedPeerId', () => {
  it('namespaces a verified SteamID64 for the relay peer registry', () => {
    expect(toVerifiedPeerId(STEAM_ID)).toBe(`steam:${STEAM_ID}`);
  });
});
