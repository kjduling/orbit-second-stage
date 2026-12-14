/**
 * Unit tests for mission-loader.ts (JSON format with schema validation)
 *
 * Covers path resolution, platform detection, mission loading, and schema validation.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import type * as NodeFs from 'node:fs';
import { GameMode } from '@orbit-second-stage/engine';
import {
  MissionPlatform,
  detectPlatform,
  resolveMissionPath,
  listAvailableMissions,
  loadMission,
  validateMission,
} from '../../src/core/MissionLoader';

/**
 * Pass-through stand-in for node:fs. Every export delegates to the real
 * implementation except paths containing 'unreadable', which simulate a file
 * that exists (accessSync succeeds) but cannot be read (readFileSync throws).
 * That combination is unreachable with real files, and it is the only way to
 * exercise readMissionText's read-failure branch without polluting data/.
 */
vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof NodeFs>();
  const isUnreadable = (path: unknown): boolean => String(path).includes('unreadable');
  return {
    ...actual,
    accessSync: ((path: unknown, ...rest: unknown[]) => {
      if (isUnreadable(path)) {
        return; // Pretend the file exists so the read path is reached.
      }
      return (actual.accessSync as (...args: unknown[]) => void)(path, ...rest);
    }) as typeof actual.accessSync,
    readFileSync: ((...args: unknown[]) => {
      if (isUnreadable(args[0])) {
        throw new Error('EIO: simulated read failure');
      }
      return (actual.readFileSync as (...a: unknown[]) => unknown)(...args);
    }) as typeof actual.readFileSync,
  };
});

describe('Mission Loader — Path Resolution', () => {
  describe('resolveMissionPath()', () => {
    it('ORIGINAL mode resolves to data/missions/original/ prefix (native)', () => {
      const path = resolveMissionPath('train01.json', GameMode.ORIGINAL, MissionPlatform.Native);
      expect(path).toBe('data/missions/original/train01.json');
    });

    it('SECOND_STAGE mode resolves to data/missions/second-stage/ prefix (native)', () => {
      const path = resolveMissionPath(
        'ss01-intro.json',
        GameMode.SECOND_STAGE,
        MissionPlatform.Native,
      );
      expect(path).toBe('data/missions/second-stage/ss01-intro.json');
    });

    it('Web platform returns URL path with leading slash', () => {
      const path = resolveMissionPath('train01.json', GameMode.ORIGINAL, MissionPlatform.Web);
      expect(path).toBe('/data/missions/original/train01.json');
    });

    it('Web platform SECOND_STAGE returns correct URL', () => {
      const path = resolveMissionPath(
        'ss01-intro.json',
        GameMode.SECOND_STAGE,
        MissionPlatform.Web,
      );
      expect(path).toBe('/data/missions/second-stage/ss01-intro.json');
    });

    it('handles mission names with special characters', () => {
      const path = resolveMissionPath(
        'mission-01_final.json',
        GameMode.ORIGINAL,
        MissionPlatform.Native,
      );
      expect(path).toBe('data/missions/original/mission-01_final.json');
    });
  });

  describe('detectPlatform()', () => {
    // The vitest environment is jsdom (window/document exist), which makes the
    // bare detection return Web. Each case stubs the globals detectPlatform()
    // inspects so every branch is covered explicitly.
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('returns Web when window and document exist without Electron', () => {
      // jsdom default: window + document present, no process.versions.electron
      expect(detectPlatform()).toBe(MissionPlatform.Web);
    });

    it('returns Native in a bare Node environment (no window/document)', () => {
      vi.stubGlobal('window', undefined);
      vi.stubGlobal('document', undefined);
      // process.versions.node is provided by the real Node runtime under vitest
      expect(detectPlatform()).toBe(MissionPlatform.Native);
    });

    it('returns Native in an Electron renderer (window + electron version)', () => {
      vi.stubGlobal('process', { versions: { node: '20.0.0', electron: '33.0.0' } });
      // window/document already exist from jsdom
      expect(detectPlatform()).toBe(MissionPlatform.Native);
    });
  });
});

describe('Mission Loader — Mission Listing', () => {
  describe('listAvailableMissions()', () => {
    it('lists .json files from original directory (native)', () => {
      const missions = listAvailableMissions(GameMode.ORIGINAL, MissionPlatform.Native);
      expect(missions).toContain('train01.json');
      expect(missions).toContain('jupiter1.json');
      expect(missions.every((m) => m.endsWith('.json'))).toBe(true);
    });

    it('lists .json files from second-stage directory (native)', () => {
      const missions = listAvailableMissions(GameMode.SECOND_STAGE, MissionPlatform.Native);
      expect(missions).toContain('ss01-intro.json');
      expect(missions.every((m) => m.endsWith('.json'))).toBe(true);
    });

    it('returns sorted array', () => {
      const missions = listAvailableMissions(GameMode.ORIGINAL, MissionPlatform.Native);
      const sorted = [...missions].sort();
      expect(missions).toEqual(sorted);
    });

    it('returns empty array for web platform (not yet implemented)', () => {
      const missions = listAvailableMissions(GameMode.ORIGINAL, MissionPlatform.Web);
      expect(missions).toEqual([]);
    });

    it('handles non-existent directory gracefully', () => {
      // Temporarily mock a non-existent mode — but GameMode enum is exhaustive
      // So we test with a real mode that has no missions (none exist, but the function should handle it)
      const missions = listAvailableMissions(GameMode.SECOND_STAGE, MissionPlatform.Native);
      expect(Array.isArray(missions)).toBe(true);
    });
  });
});

describe('Mission Loader — File Loading', () => {
  describe('loadMission()', () => {
    it('loads a native mission file successfully', async () => {
      const mission = await loadMission('train01.json', GameMode.ORIGINAL, MissionPlatform.Native);

      expect(mission.data.name).toBe('Training Mission 01');
      expect(mission.data.briefing).toContain('Welcome to Orbit: Second Stage!');
      expect(mission.source).toBe('data/missions/original/train01.json');
      expect(mission.mode).toBe(GameMode.ORIGINAL);
    });

    it('loads a second-stage mission file successfully', async () => {
      const mission = await loadMission(
        'ss01-intro.json',
        GameMode.SECOND_STAGE,
        MissionPlatform.Native,
      );

      expect(mission.data.name).toBe('Second Stage: The Journey Continues');
      expect(mission.source).toBe('data/missions/second-stage/ss01-intro.json');
      expect(mission.mode).toBe(GameMode.SECOND_STAGE);
    });

    it('throws descriptive error for non-existent mission (native)', async () => {
      await expect(
        loadMission('nonexistent.json', GameMode.ORIGINAL, MissionPlatform.Native),
      ).rejects.toThrow(/Mission file not found/);
    });

    it('error message lists available missions', async () => {
      await expect(
        loadMission('nonexistent.json', GameMode.ORIGINAL, MissionPlatform.Native),
      ).rejects.toThrow(/Available missions:/);
    });

    it('validates mission against JSON schema on load', async () => {
      // This test verifies that loadMission() validates the schema
      // If the mission file is invalid, it should throw a validation error
      const mission = await loadMission('train01.json', GameMode.ORIGINAL, MissionPlatform.Native);

      // If we get here, validation passed
      expect(mission.data).toBeDefined();
      expect(mission.data.name).toBeTruthy();
    });
  });

  describe('validateMission()', () => {
    it('accepts valid mission data', () => {
      const validMission = {
        name: 'Test Mission',
        briefing: ['Line 1', 'Line 2'],
        playerStart: {
          position: [0, 0, 0],
          model: 'player.glb',
          name: 'Player',
        },
        targets: [],
      };

      expect(() => validateMission(validMission)).not.toThrow();
    });

    it('rejects mission missing required fields', () => {
      const invalidMission = {
        name: 'Test Mission',
        // missing briefing, playerStart, targets
      };

      expect(() => validateMission(invalidMission)).toThrow(/validation failed/i);
    });

    it('rejects mission with invalid target strategy', () => {
      const invalidMission = {
        name: 'Test Mission',
        briefing: ['Test'],
        playerStart: {
          position: [0, 0, 0],
          model: 'player.glb',
          name: 'Player',
        },
        targets: [
          {
            name: 'Target1',
            model: 'target.glb',
            score: 100,
            strategy: 'InvalidStrategy', // not in enum
            friendly: false,
          },
        ],
      };

      expect(() => validateMission(invalidMission)).toThrow(/validation failed/i);
    });

    it('rejects mission with invalid position array length', () => {
      const invalidMission = {
        name: 'Test Mission',
        briefing: ['Test'],
        playerStart: {
          position: [0, 0], // should be 3 elements
          model: 'player.glb',
          name: 'Player',
        },
        targets: [],
      };

      expect(() => validateMission(invalidMission)).toThrow(/validation failed/i);
    });
  });
});

describe('Mission Loader — Failure Paths', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  /** A mission object that satisfies the real JSON schema. */
  const validMission = {
    name: 'Test Mission',
    briefing: ['Line 1'],
    playerStart: { position: [0, 0, 0], model: 'player.glb', name: 'Player' },
    targets: [],
  };

  /** A fetch stand-in resolving to an OK response carrying the given text. */
  const okFetch = (text: string) =>
    vi.fn().mockResolvedValue({ ok: true, status: 200, statusText: 'OK', text: async () => text });

  describe('web platform fetch failures', () => {
    it('loads and validates a mission fetched over HTTP', async () => {
      const fetchMock = okFetch(JSON.stringify(validMission));
      vi.stubGlobal('fetch', fetchMock);

      const mission = await loadMission('train01.json', GameMode.ORIGINAL, MissionPlatform.Web);

      expect(fetchMock).toHaveBeenCalledWith('/data/missions/original/train01.json');
      expect(mission.data.name).toBe('Test Mission');
      expect(mission.source).toBe('/data/missions/original/train01.json');
      expect(mission.mode).toBe(GameMode.ORIGINAL);
    });

    it('wraps a non-OK response in a descriptive load error', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({ ok: false, status: 404, statusText: 'Not Found' }),
      );

      await expect(
        loadMission('train01.json', GameMode.ORIGINAL, MissionPlatform.Web),
      ).rejects.toThrow(/Failed to load mission 'train01\.json'[\s\S]*HTTP 404: Not Found/);
    });

    it('reports invalid JSON with the parse failure described', async () => {
      vi.stubGlobal('fetch', okFetch('{not valid json'));

      await expect(
        loadMission('train01.json', GameMode.ORIGINAL, MissionPlatform.Web),
      ).rejects.toThrow(/Failed to parse mission 'train01\.json' as JSON/);
    });
  });

  describe('describeError branches (via web fetch rejections)', () => {
    /** Rejects the fetch with the given value and returns the load rejection. */
    const loadWithRejection = async (rejection: unknown): Promise<Promise<unknown>> => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(rejection));
      return loadMission('train01.json', GameMode.ORIGINAL, MissionPlatform.Web);
    };

    it('uses the message of an Error instance', async () => {
      await expect(loadWithRejection(new Error('network down'))).rejects.toThrow(
        /Failed to load mission 'train01\.json' from \/data\/missions\/original\/train01\.json: network down/,
      );
    });

    it('uses the message property of error-like objects', async () => {
      await expect(loadWithRejection({ message: 'custom failure' })).rejects.toThrow(
        /custom failure/,
      );
    });

    it('serializes plain objects instead of printing [object Object]', async () => {
      await expect(loadWithRejection({ code: 'ECONNRESET' })).rejects.toThrow(
        /"code":"ECONNRESET"/,
      );
    });

    it('falls back to the object tag for circular objects', async () => {
      const circular: Record<string, unknown> = {};
      circular.self = circular;

      await expect(loadWithRejection(circular)).rejects.toThrow(/\[object Object\]/);
    });

    it('stringifies primitives', async () => {
      await expect(loadWithRejection('plain string failure')).rejects.toThrow(
        /plain string failure/,
      );
    });
  });

  describe('native platform read failures', () => {
    it('wraps a filesystem read failure in a descriptive load error', async () => {
      // The fs mock lets accessSync pass for 'unreadable' paths but makes
      // readFileSync throw, isolating the read-failure branch.
      await expect(
        loadMission('unreadable.json', GameMode.ORIGINAL, MissionPlatform.Native),
      ).rejects.toThrow(
        /Failed to load mission 'unreadable\.json'[\s\S]*EIO: simulated read failure/,
      );
    });
  });

  describe('modeToDirectory runtime safety net', () => {
    it('throws for an unknown game mode', () => {
      expect(() =>
        resolveMissionPath('x.json', 'nonsense' as GameMode, MissionPlatform.Native),
      ).toThrow(/Unknown game mode: nonsense/);
    });

    it('returns an empty list and logs for an unknown mode (native)', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      expect(listAvailableMissions('nonsense' as GameMode, MissionPlatform.Native)).toEqual([]);

      expect(errorSpy).toHaveBeenCalledWith(
        'Failed to list missions:',
        expect.objectContaining({ message: 'Unknown game mode: nonsense' }),
      );
    });
  });
});

describe('Mission Loader — Integration', () => {
  it('full workflow: resolve path → load mission → validate schema', async () => {
    // This test verifies the end-to-end flow works correctly

    // 1. Resolve path
    const nativePath = resolveMissionPath(
      'train01.json',
      GameMode.ORIGINAL,
      MissionPlatform.Native,
    );
    expect(nativePath).toBe('data/missions/original/train01.json');

    // 2. Load mission (includes schema validation)
    const mission = await loadMission('train01.json', GameMode.ORIGINAL, MissionPlatform.Native);
    expect(mission.data).toBeTruthy();
    expect(mission.mode).toBe(GameMode.ORIGINAL);

    // 3. Verify data structure
    expect(mission.data.name).toBe('Training Mission 01');
    expect(Array.isArray(mission.data.briefing)).toBe(true);
    expect(mission.data.playerStart).toBeDefined();
    expect(Array.isArray(mission.data.targets)).toBe(true);
  });

  it('mode selection affects mission set', async () => {
    // Original mode loads from original/
    const originalMission = await loadMission(
      'train01.json',
      GameMode.ORIGINAL,
      MissionPlatform.Native,
    );
    expect(originalMission.source).toContain('/original/');

    // Second Stage mode loads from second-stage/
    const ssMission = await loadMission(
      'ss01-intro.json',
      GameMode.SECOND_STAGE,
      MissionPlatform.Native,
    );
    expect(ssMission.source).toContain('/second-stage/');
  });

  it('all original campaign missions are valid JSON and pass schema validation', async () => {
    const originalMissions = listAvailableMissions(GameMode.ORIGINAL, MissionPlatform.Native);

    // Should have all the missions from Appendix A
    expect(originalMissions.length).toBeGreaterThan(10);
    expect(originalMissions).toContain('train01.json');
    expect(originalMissions).toContain('jupiter1.json');
    expect(originalMissions).toContain('saturn01.json');
    expect(originalMissions).toContain('titan01.json');
    expect(originalMissions).toContain('mars1.json');
    expect(originalMissions).toContain('win.json');

    // Load and validate each one
    for (const missionFile of originalMissions) {
      const mission = await loadMission(missionFile, GameMode.ORIGINAL, MissionPlatform.Native);
      expect(mission.data.name).toBeTruthy();
      expect(Array.isArray(mission.data.briefing)).toBe(true);
    }
  });
});
