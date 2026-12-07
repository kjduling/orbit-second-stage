import { describe, it, expect } from 'vitest';
import {
  DEFAULT_STEAM_APP_ID,
  DEFAULT_MAX_PLAYERS,
  SteamJoinResult,
  resolveAppId,
  toLobbyInfo,
  mapJoinFailure,
  encodeEvent,
  isUsablePersonaName,
  usablePersonaName,
  type RawLobby,
  type SteamEvent,
} from '../../src/network/SteamworksIntegration';

describe('resolveAppId', () => {
  it('returns the default when env is missing or empty', () => {
    expect(resolveAppId()).toBe(DEFAULT_STEAM_APP_ID);
    expect(resolveAppId({})).toBe(DEFAULT_STEAM_APP_ID);
    expect(resolveAppId({ STEAM_APP_ID: '' })).toBe(DEFAULT_STEAM_APP_ID);
    expect(resolveAppId({ STEAM_APP_ID: '   ' })).toBe(DEFAULT_STEAM_APP_ID);
  });

  it('parses a valid STEAM_APP_ID override', () => {
    expect(resolveAppId({ STEAM_APP_ID: '730' })).toBe(730);
  });

  it('falls back to the default for garbage or non-positive values', () => {
    expect(resolveAppId({ STEAM_APP_ID: 'not-a-number' })).toBe(DEFAULT_STEAM_APP_ID);
    expect(resolveAppId({ STEAM_APP_ID: '-5' })).toBe(DEFAULT_STEAM_APP_ID);
    expect(resolveAppId({ STEAM_APP_ID: '0' })).toBe(DEFAULT_STEAM_APP_ID);
  });
});

const makeRawLobby = (
  overrides: Partial<RawLobby> & { data?: Record<string, string> } = {},
): RawLobby => ({
  id: overrides.id ?? BigInt('1234567890'),
  getMemberCount: overrides.getMemberCount ?? (() => BigInt('3')),
  getMemberLimit: overrides.getMemberLimit ?? (() => BigInt('8')),
  getOwner: overrides.getOwner ?? (() => ({ steamId64: BigInt('76561198000000000') })),
  getData: overrides.getData ?? ((key: string) => overrides.data?.[key] ?? null),
});

describe('toLobbyInfo', () => {
  it('maps a complete raw lobby object', () => {
    const info = toLobbyInfo(
      makeRawLobby({ data: { serverName: 'Kevin Server', owner: 'Kevin', isPrivate: 'false' } }),
    );
    expect(info).toEqual({
      lobbyId: '1234567890',
      serverName: 'Kevin Server',
      ownerName: 'Kevin',
      currentPlayers: 3,
      maxPlayers: 8,
      isPrivate: false,
    });
  });

  it('handles missing fields with safe defaults', () => {
    const info = toLobbyInfo({});
    expect(info.lobbyId).toBe('0');
    expect(info.serverName).toBe('');
    expect(info.ownerName).toBe('');
    expect(info.currentPlayers).toBe(0);
    expect(info.maxPlayers).toBe(DEFAULT_MAX_PLAYERS);
    expect(info.isPrivate).toBe(false);
  });

  it('survives throwing accessors and weird types', () => {
    const info = toLobbyInfo({
      id: '999' as unknown as bigint,
      getMemberCount: () => {
        throw new Error('boom');
      },
      getMemberLimit: () => null,
      getOwner: () => {
        throw new Error('boom');
      },
      getData: () => {
        throw new Error('boom');
      },
    });
    expect(info.lobbyId).toBe('999');
    expect(info.currentPlayers).toBe(0);
    expect(info.maxPlayers).toBe(DEFAULT_MAX_PLAYERS);
    expect(info.serverName).toBe('');
  });

  it('falls back to server_name key when serverName is absent', () => {
    const info = toLobbyInfo(makeRawLobby({ data: { server_name: 'Legacy Name' } }));
    expect(info.serverName).toBe('Legacy Name');
  });

  it('marks private lobbies', () => {
    const info = toLobbyInfo(makeRawLobby({ data: { isPrivate: 'true' } }));
    expect(info.isPrivate).toBe(true);
  });
});

describe('mapJoinFailure', () => {
  it('maps numeric Steam result codes', () => {
    expect(mapJoinFailure(1)).toBe(SteamJoinResult.FailedToJoin);
    expect(mapJoinFailure(2)).toBe(SteamJoinResult.CouldNotRetrieveAddress);
    expect(mapJoinFailure(15)).toBe(SteamJoinResult.SessionFull);
    expect(mapJoinFailure(17)).toBe(SteamJoinResult.CouldNotRetrieveAddress);
    expect(mapJoinFailure(34)).toBe(SteamJoinResult.SessionDoesNotExist);
    expect(mapJoinFailure(9999)).toBe(SteamJoinResult.UnknownError);
  });

  it('maps error messages', () => {
    expect(mapJoinFailure(new Error('Lobby is full'))).toBe(SteamJoinResult.SessionFull);
    expect(mapJoinFailure('lobby does not exist')).toBe(SteamJoinResult.SessionDoesNotExist);
    expect(mapJoinFailure('already in a session')).toBe(SteamJoinResult.AlreadyInSession);
    expect(mapJoinFailure('connection timeout')).toBe(SteamJoinResult.CouldNotRetrieveAddress);
    expect(mapJoinFailure('join failed')).toBe(SteamJoinResult.FailedToJoin);
  });

  it('returns UnknownError for undefined or unrecognized input', () => {
    expect(mapJoinFailure(undefined)).toBe(SteamJoinResult.UnknownError);
    expect(mapJoinFailure('something weird')).toBe(SteamJoinResult.UnknownError);
  });
});

describe('persona name helpers', () => {
  it('rejects Steam placeholder names and blanks', () => {
    expect(isUsablePersonaName('[unknown]')).toBe(false);
    expect(isUsablePersonaName('[UNKNOWN PERSON]')).toBe(false);
    expect(isUsablePersonaName('')).toBe(false);
    expect(isUsablePersonaName('   ')).toBe(false);
    expect(isUsablePersonaName(null)).toBe(false);
    expect(isUsablePersonaName(undefined)).toBe(false);
  });

  it('accepts real names, including clan-tag prefixes', () => {
    expect(isUsablePersonaName('[DdS] Kevin')).toBe(true);
    expect(usablePersonaName('  Kevin  ')).toBe('Kevin');
    expect(usablePersonaName('[unknown]')).toBeNull();
  });
});

describe('encodeEvent', () => {
  it('normalizes message-received payloads to plain number arrays', () => {
    const event: SteamEvent = {
      type: 'message-received',
      fromSteamId: '76561198000000000',
      data: [1, 2, 3],
    };
    const encoded = encodeEvent(event);
    expect(encoded).toEqual(event);
    expect(Array.isArray((encoded as { data: number[] }).data)).toBe(true);
  });

  it('passes other events through unchanged', () => {
    const event: SteamEvent = { type: 'host-complete', success: true };
    expect(encodeEvent(event)).toBe(event);
  });
});
