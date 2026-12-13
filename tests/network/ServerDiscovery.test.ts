import { describe, it, expect, vi } from 'vitest';
import type {
  FetchLike,
  GetServerListQuery,
  IGameServersService,
  SleepLike,
} from '../../src/network/ServerDiscovery';
import {
  DEFAULT_STEAM_WEB_API_BASE,
  GET_SERVER_LIST_PATH,
  ServerDiscoveryErrorCode,
  ServerDiscoveryError,
  HttpGameServersService,
  ServerDiscovery,
  defaultSleep,
  parseServerListPayload,
} from '../../src/network/ServerDiscovery';

// ---------------------------------------------------------------------------
// Fixtures & fakes
// ---------------------------------------------------------------------------

const API_KEY = 'FAKE-PUBLISHER-KEY';
const APP_ID = 440;

/** A realistic GetServerList payload (Steam's `servers` top-level shape). */
function validPayload(
  servers: unknown[] = [
    { appid: 440, gamedir: 'tf', addr: '162.254.192.73:27021' },
    { appid: 440, gamedir: 'tf', addr: '208.78.164.3:27015' },
  ],
): unknown {
  return { appproblem: 0, app: { appid: 440, name: 'Team Fortress 2' }, servers };
}

/** Fetch stub that returns canned responses in order (or throws). */
function fakeFetch(
  results: Array<{ body?: string; ok?: boolean; status?: number } | Error>,
): FetchLike & { calls: string[] } {
  const calls: string[] = [];
  let index = 0;
  const fn = async (
    url: string,
  ): Promise<{ ok: boolean; status: number; text(): Promise<string> }> => {
    calls.push(url);
    const result = results[Math.min(index, results.length - 1)];
    index += 1;
    if (result instanceof Error) throw result;
    return {
      ok: result.ok ?? true,
      status: result.status ?? 200,
      text: async () => result.body ?? '',
    };
  };
  return Object.assign(fn, { calls });
}

/** Sleep stub that records the delays it was asked for (instant in tests). */
function fakeSleep(): SleepLike & { delays: number[] } {
  const delays: number[] = [];
  const fn = async (ms: number): Promise<void> => {
    delays.push(ms);
  };
  return Object.assign(fn, { delays });
}

/** Fake IGameServersService seam returning a canned payload (or throwing). */
class FakeGameServersService implements IGameServersService {
  readonly queries: GetServerListQuery[] = [];
  constructor(private readonly payload: unknown | Error = validPayload()) {}

  async getServerList(query: GetServerListQuery): Promise<unknown> {
    this.queries.push(query);
    if (this.payload instanceof Error) throw this.payload;
    return this.payload;
  }
}

/** Capture a ServerDiscoveryError thrown by an async call. */
async function captureError(promise: Promise<unknown>): Promise<ServerDiscoveryError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ServerDiscoveryError);
    return error as ServerDiscoveryError;
  }
  throw new Error('Expected the call to reject with a ServerDiscoveryError');
}

function makeService(
  fetchImpl: FetchLike,
  extra: Partial<ConstructorParameters<typeof HttpGameServersService>[0]> = {},
): HttpGameServersService {
  return new HttpGameServersService({ apiKey: API_KEY, fetchImpl, ...extra });
}

// ---------------------------------------------------------------------------
// defaultSleep — real-timer backoff primitive
// ---------------------------------------------------------------------------

describe('defaultSleep', () => {
  it('resolves only after the requested delay has elapsed', async () => {
    vi.useFakeTimers();
    try {
      let resolved = false;
      const promise = defaultSleep(100).then(() => {
        resolved = true;
      });
      await vi.advanceTimersByTimeAsync(99);
      expect(resolved).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      await promise;
      expect(resolved).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

// ---------------------------------------------------------------------------
// HttpGameServersService — URL construction & happy path
// ---------------------------------------------------------------------------

describe('HttpGameServersService', () => {
  it('requires an API key at construction time', () => {
    expect(() => new HttpGameServersService({ apiKey: '' })).toThrow(ServerDiscoveryError);
    try {
      new HttpGameServersService({ apiKey: '' });
    } catch (error) {
      expect((error as ServerDiscoveryError).code).toBe(ServerDiscoveryErrorCode.MissingParameter);
    }
  });

  it('requires a positive integer appid', async () => {
    // The fetch is never reached — appid validation throws first.
    const service = makeService(fakeFetch([{ body: '{}' }]));
    const error = await captureError(service.getServerList({ appid: 0 }));
    expect(error.code).toBe(ServerDiscoveryErrorCode.MissingParameter);
  });

  it('builds the GetServerList URL with key, appid and format=json', async () => {
    const fetchImpl = fakeFetch([{ body: JSON.stringify(validPayload()) }]);
    const service = makeService(fetchImpl);
    await service.getServerList({ appid: APP_ID });
    expect(fetchImpl.calls).toHaveLength(1);
    const url = new URL(fetchImpl.calls[0]);
    expect(url.origin + url.pathname).toBe(DEFAULT_STEAM_WEB_API_BASE + GET_SERVER_LIST_PATH);
    expect(url.searchParams.get('key')).toBe(API_KEY);
    expect(url.searchParams.get('appid')).toBe(String(APP_ID));
    expect(url.searchParams.get('format')).toBe('json');
    expect(url.searchParams.has('limit')).toBe(false);
    expect(url.searchParams.has('filter')).toBe(false);
  });

  it('includes limit and filter when provided', async () => {
    const fetchImpl = fakeFetch([{ body: JSON.stringify(validPayload()) }]);
    const service = makeService(fetchImpl);
    await service.getServerList({ appid: APP_ID, limit: 50, filter: '\\addr\\1.2.3.4:27015' });
    const url = new URL(fetchImpl.calls[0]);
    expect(url.searchParams.get('limit')).toBe('50');
    expect(url.searchParams.get('filter')).toBe('\\addr\\1.2.3.4:27015');
  });

  it('honours a custom api base', async () => {
    const fetchImpl = fakeFetch([{ body: JSON.stringify(validPayload()) }]);
    const service = makeService(fetchImpl, { apiBase: 'https://steam.example.test' });
    await service.getServerList({ appid: APP_ID });
    expect(fetchImpl.calls[0].startsWith('https://steam.example.test' + GET_SERVER_LIST_PATH)).toBe(
      true,
    );
  });

  it('resolves with the raw parsed payload on success', async () => {
    const payload = validPayload();
    const service = makeService(fakeFetch([{ body: JSON.stringify(payload) }]));
    await expect(service.getServerList({ appid: APP_ID })).resolves.toEqual(payload);
  });
});

// ---------------------------------------------------------------------------
// HttpGameServersService — rate limiting & exponential backoff (sad path)
// ---------------------------------------------------------------------------

describe('HttpGameServersService rate limiting', () => {
  it('retries HTTP 429 with exponential backoff and succeeds', async () => {
    const fetchImpl = fakeFetch([
      { ok: false, status: 429 },
      { ok: false, status: 429 },
      { body: JSON.stringify(validPayload()) },
    ]);
    const sleep = fakeSleep();
    const service = makeService(fetchImpl, { sleepImpl: sleep, baseDelayMs: 100 });

    await expect(service.getServerList({ appid: APP_ID })).resolves.toBeDefined();
    expect(fetchImpl.calls).toHaveLength(3);
    expect(sleep.delays).toEqual([100, 200]);
  });

  it('caps the backoff delay at maxDelayMs', async () => {
    const fetchImpl = fakeFetch([
      { ok: false, status: 429 },
      { ok: false, status: 429 },
      { ok: false, status: 429 },
      { body: JSON.stringify(validPayload()) },
    ]);
    const sleep = fakeSleep();
    const service = makeService(fetchImpl, {
      sleepImpl: sleep,
      baseDelayMs: 1000,
      maxDelayMs: 1500,
    });

    await expect(service.getServerList({ appid: APP_ID })).resolves.toBeDefined();
    expect(sleep.delays).toEqual([1000, 1500, 1500]);
  });

  it('throws RateLimited when retries are exhausted', async () => {
    const fetchImpl = fakeFetch([{ ok: false, status: 429 }]);
    const sleep = fakeSleep();
    const service = makeService(fetchImpl, { sleepImpl: sleep, maxRetries: 2, baseDelayMs: 10 });

    const error = await captureError(service.getServerList({ appid: APP_ID }));
    expect(error.code).toBe(ServerDiscoveryErrorCode.RateLimited);
    // 1 initial attempt + 2 retries = 3 fetches, 2 sleeps.
    expect(fetchImpl.calls).toHaveLength(3);
    expect(sleep.delays).toEqual([10, 20]);
  });

  it('does not retry non-429 HTTP errors', async () => {
    const fetchImpl = fakeFetch([{ ok: false, status: 500 }]);
    const sleep = fakeSleep();
    const service = makeService(fetchImpl, { sleepImpl: sleep });

    const error = await captureError(service.getServerList({ appid: APP_ID }));
    expect(error.code).toBe(ServerDiscoveryErrorCode.NetworkError);
    expect(fetchImpl.calls).toHaveLength(1);
    expect(sleep.delays).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// HttpGameServersService — transport failures (sad path)
// ---------------------------------------------------------------------------

describe('HttpGameServersService transport failures', () => {
  it('wraps fetch exceptions in a NetworkError', async () => {
    const service = makeService(fakeFetch([new Error('socket hang up')]));
    const error = await captureError(service.getServerList({ appid: APP_ID }));
    expect(error.code).toBe(ServerDiscoveryErrorCode.NetworkError);
    expect(error.message).toContain('socket hang up');
  });

  it('wraps malformed JSON bodies in a NetworkError', async () => {
    const service = makeService(fakeFetch([{ body: 'not json at all' }]));
    const error = await captureError(service.getServerList({ appid: APP_ID }));
    expect(error.code).toBe(ServerDiscoveryErrorCode.NetworkError);
  });

  it('reports a missing fetch implementation as a NetworkError', async () => {
    const service = new HttpGameServersService({ apiKey: API_KEY, fetchImpl: undefined });
    // Force the "no global fetch" branch by stubbing globalThis.fetch away.
    const originalFetch = globalThis.fetch;
    // @ts-expect-error - deliberately removing fetch for this test
    globalThis.fetch = undefined;
    try {
      const error = await captureError(service.getServerList({ appid: APP_ID }));
      expect(error.code).toBe(ServerDiscoveryErrorCode.NetworkError);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

// ---------------------------------------------------------------------------
// parseServerListPayload — normalization
// ---------------------------------------------------------------------------

describe('parseServerListPayload', () => {
  it('normalizes a valid payload into DiscoveredServer entries', () => {
    const servers = parseServerListPayload(
      validPayload([
        { appid: 440, gamedir: 'tf', addr: '162.254.192.73:27021' },
        { appid: 440, gamedir: 'tf', addr: '208.78.164.3:27015' },
      ]),
    );
    expect(servers).toEqual([
      {
        addr: '162.254.192.73:27021',
        ip: '162.254.192.73',
        port: 27021,
        appid: 440,
        gamedir: 'tf',
      },
      { addr: '208.78.164.3:27015', ip: '208.78.164.3', port: 27015, appid: 440, gamedir: 'tf' },
    ]);
  });

  it('accepts the response-wrapped shape too', () => {
    const servers = parseServerListPayload({
      response: { servers: [{ addr: '10.0.0.1:27015' }] },
    });
    expect(servers).toEqual([{ addr: '10.0.0.1:27015', ip: '10.0.0.1', port: 27015 }]);
  });

  it('returns an empty array when no servers are registered', () => {
    expect(parseServerListPayload({ appproblem: 0, servers: [] })).toEqual([]);
    expect(parseServerListPayload({})).toEqual([]);
    expect(parseServerListPayload({ servers: null })).toEqual([]);
  });

  it('skips entries without a usable addr instead of failing the list', () => {
    const servers = parseServerListPayload(
      validPayload([
        { appid: 440, addr: '10.0.0.1:27015' },
        { appid: 440 }, // no addr
        'garbage', // not an object
        { addr: 'no-port-here' }, // unparseable addr
        { addr: '10.0.0.2:99999' }, // port out of range
        null,
      ]),
    );
    expect(servers).toEqual([{ addr: '10.0.0.1:27015', ip: '10.0.0.1', port: 27015, appid: 440 }]);
  });

  it('handles bracketed IPv6 addrs', () => {
    const servers = parseServerListPayload({ servers: [{ addr: '[::1]:27015' }] });
    expect(servers).toEqual([{ addr: '[::1]:27015', ip: '[::1]', port: 27015 }]);
  });

  it('rejects non-object payloads as InvalidPayload', () => {
    for (const payload of [null, undefined, 'string', 42, []]) {
      let error: ServerDiscoveryError | undefined;
      try {
        parseServerListPayload(payload);
      } catch (caught) {
        error = caught as ServerDiscoveryError;
      }
      expect(error?.code).toBe(ServerDiscoveryErrorCode.InvalidPayload);
    }
  });
});

// ---------------------------------------------------------------------------
// ServerDiscovery — façade & JSON payload
// ---------------------------------------------------------------------------

describe('ServerDiscovery', () => {
  it('requires an IGameServersService seam', () => {
    // @ts-expect-error - deliberately passing nothing
    expect(() => new ServerDiscovery({})).toThrow(ServerDiscoveryError);
  });

  it('returns the normalized server list from the seam', async () => {
    const service = new FakeGameServersService(validPayload());
    const discovery = new ServerDiscovery({ service });
    const servers = await discovery.getServerList({ appid: APP_ID });
    expect(servers).toHaveLength(2);
    expect(servers[0]).toMatchObject({ ip: '162.254.192.73', port: 27021, appid: 440 });
    expect(service.queries).toEqual([{ appid: APP_ID }]);
  });

  it('returns an empty array when the seam reports no servers', async () => {
    const discovery = new ServerDiscovery({ service: new FakeGameServersService({ servers: [] }) });
    await expect(discovery.getServerList({ appid: APP_ID })).resolves.toEqual([]);
  });

  it('propagates seam failures untouched', async () => {
    const failure = new ServerDiscoveryError(ServerDiscoveryErrorCode.RateLimited, 'rate limited');
    const discovery = new ServerDiscovery({ service: new FakeGameServersService(failure) });
    const error = await captureError(discovery.getServerList({ appid: APP_ID }));
    expect(error).toBe(failure);
  });

  it('getServerListJson returns the exact JSON array payload', async () => {
    const discovery = new ServerDiscovery({ service: new FakeGameServersService() });
    const json = await discovery.getServerListJson({ appid: APP_ID });
    expect(JSON.parse(json)).toEqual([
      {
        addr: '162.254.192.73:27021',
        ip: '162.254.192.73',
        port: 27021,
        appid: 440,
        gamedir: 'tf',
      },
      { addr: '208.78.164.3:27015', ip: '208.78.164.3', port: 27015, appid: 440, gamedir: 'tf' },
    ]);
  });

  it('getServerListJson returns "[]" when no servers are found', async () => {
    const discovery = new ServerDiscovery({ service: new FakeGameServersService({ servers: [] }) });
    await expect(discovery.getServerListJson({ appid: APP_ID })).resolves.toBe('[]');
  });

  it('end-to-end: HTTP service + façade over a fake fetch', async () => {
    const fetchImpl = fakeFetch([
      { ok: false, status: 429 },
      { body: JSON.stringify(validPayload([{ appid: 440, addr: '10.0.0.9:7777' }])) },
    ]);
    const sleep = fakeSleep();
    const discovery = new ServerDiscovery({
      service: makeService(fetchImpl, { sleepImpl: sleep }),
    });
    const json = await discovery.getServerListJson({ appid: APP_ID, limit: 10 });
    expect(JSON.parse(json)).toEqual([
      { addr: '10.0.0.9:7777', ip: '10.0.0.9', port: 7777, appid: 440 },
    ]);
    expect(fetchImpl.calls).toHaveLength(2);
    expect(sleep.delays).toEqual([1000]);
  });
});
