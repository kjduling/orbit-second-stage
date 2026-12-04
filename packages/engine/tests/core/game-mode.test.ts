import { describe, it, expect, beforeEach, vi } from 'vitest';

// --- localStorage mock (shared across all tests) --------------------------------
const mockStorage = new Map<string, string>();

function createMockLocalStorage() {
  return {
    getItem: vi.fn((key: string) => mockStorage.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => mockStorage.set(key, value)),
    removeItem: vi.fn((key: string) => mockStorage.delete(key)),
    clear: vi.fn(() => mockStorage.clear()),
  };
}

let mockLocalStorage = createMockLocalStorage();

Object.defineProperty(globalThis, 'localStorage', {
  value: mockLocalStorage,
  writable: true,
  configurable: true,
});

function resetTestEnvironment(): void {
  mockStorage.clear();
  vi.clearAllMocks();
  mockLocalStorage = createMockLocalStorage();
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockLocalStorage,
    writable: true,
    configurable: true,
  });
  vi.resetModules();
}

// --- GameMode enum tests --------------------------------------------------------

describe('GameMode enum', () => {
  it('has ORIGINAL with value "original"', async () => {
    const mod = await import('../../src/core/game-mode.js');
    expect(mod.GameMode.ORIGINAL).toBe('original');
  });

  it('has SECOND_STAGE with value "second-stage"', async () => {
    const mod = await import('../../src/core/game-mode.js');
    expect(mod.GameMode.SECOND_STAGE).toBe('second-stage');
  });

  it('has exactly two members', async () => {
    const mod = await import('../../src/core/game-mode.js');
    const values = Object.values(mod.GameMode);
    expect(values).toHaveLength(2);
  });
});

// --- ActiveGameMode happy paths -------------------------------------------------

describe('ActiveGameMode — happy paths', () => {
  beforeEach(() => {
    resetTestEnvironment();
  });

  it('default mode is ORIGINAL after init', async () => {
    const mod = await import('../../src/core/game-mode.js');
    mod.ActiveGameMode.init();
    expect(mod.ActiveGameMode.getMode()).toBe(mod.GameMode.ORIGINAL);
  });

  it('switching to SECOND_STAGE changes active mode', async () => {
    const mod = await import('../../src/core/game-mode.js');
    mod.ActiveGameMode.init();
    for (let i = 0; i < 10; i++) {
      mod.ActiveGameMode.recordMissionComplete(mod.GameMode.ORIGINAL);
    }
    mod.ActiveGameMode.setMode(mod.GameMode.SECOND_STAGE);
    expect(mod.ActiveGameMode.getMode()).toBe(mod.GameMode.SECOND_STAGE);
  });

  it('mode persists across getMode/setMode calls', async () => {
    const mod = await import('../../src/core/game-mode.js');
    mod.ActiveGameMode.init();
    expect(mod.ActiveGameMode.getMode()).toBe(mod.GameMode.ORIGINAL);

    for (let i = 0; i < 10; i++) {
      mod.ActiveGameMode.recordMissionComplete(mod.GameMode.ORIGINAL);
    }
    mod.ActiveGameMode.setMode(mod.GameMode.SECOND_STAGE);
    expect(mod.ActiveGameMode.getMode()).toBe(mod.GameMode.SECOND_STAGE);

    mod.ActiveGameMode.setMode(mod.GameMode.ORIGINAL);
    expect(mod.ActiveGameMode.getMode()).toBe(mod.GameMode.ORIGINAL);
  });

  it('Second Stage unlocks after completing all Original missions', async () => {
    const mod = await import('../../src/core/game-mode.js');
    mod.ActiveGameMode.init();
    expect(mod.ActiveGameMode.isUnlocked(mod.GameMode.SECOND_STAGE)).toBe(false);

    for (let i = 0; i < 9; i++) {
      mod.ActiveGameMode.recordMissionComplete(mod.GameMode.ORIGINAL);
    }
    expect(mod.ActiveGameMode.isUnlocked(mod.GameMode.SECOND_STAGE)).toBe(false);

    mod.ActiveGameMode.recordMissionComplete(mod.GameMode.ORIGINAL);
    expect(mod.ActiveGameMode.isUnlocked(mod.GameMode.SECOND_STAGE)).toBe(true);
  });

  it('records mission completion and tracks progress', async () => {
    const mod = await import('../../src/core/game-mode.js');
    mod.ActiveGameMode.init();
    expect(mod.ActiveGameMode.getMissionsCompleted()).toBe(0);
    expect(mod.ActiveGameMode.getTotalMissions()).toBe(10);

    mod.ActiveGameMode.recordMissionComplete(mod.GameMode.ORIGINAL);
    expect(mod.ActiveGameMode.getMissionsCompleted()).toBe(1);

    for (let i = 0; i < 9; i++) {
      mod.ActiveGameMode.recordMissionComplete(mod.GameMode.ORIGINAL);
    }
    expect(mod.ActiveGameMode.getMissionsCompleted()).toBe(10);
    expect(mod.ActiveGameMode.getTotalMissions()).toBe(10);
  });

  it('persisted save data loads on re-init', async () => {
    // Skip beforeEach reset — we need localStorage to persist across module reload
    const mod = await import('../../src/core/game-mode.js');
    mod.ActiveGameMode.init();

    for (let i = 0; i < 5; i++) {
      mod.ActiveGameMode.recordMissionComplete(mod.GameMode.ORIGINAL);
    }
    // Unlock Second Stage by completing all 10 Original missions
    for (let i = 0; i < 5; i++) {
      mod.ActiveGameMode.recordMissionComplete(mod.GameMode.ORIGINAL);
    }
    mod.ActiveGameMode.setMode(mod.GameMode.SECOND_STAGE);

    // Now reset module state but keep localStorage data intact
    vi.clearAllMocks();
    vi.resetModules();

    const mod2 = await import('../../src/core/game-mode.js');
    mod2.ActiveGameMode.init();

    expect(mod2.ActiveGameMode.getMode()).toBe(mod2.GameMode.SECOND_STAGE);
    // No Second Stage missions were completed, only Original (10)
    expect(mod2.ActiveGameMode.getMissionsCompleted()).toBe(0);
  });
});

// --- ActiveGameMode sad paths ---------------------------------------------------

describe('ActiveGameMode — sad paths', () => {
  beforeEach(() => {
    resetTestEnvironment();
  });

  it('getMode before init throws descriptive error', async () => {
    const mod = await import('../../src/core/game-mode.js');
    expect(() => mod.ActiveGameMode.getMode()).toThrow(
      'ActiveGameMode not initialised — call init() first',
    );
  });

  it('setMode before init throws descriptive error', async () => {
    const mod = await import('../../src/core/game-mode.js');
    expect(() => mod.ActiveGameMode.setMode(mod.GameMode.ORIGINAL)).toThrow(
      'ActiveGameMode not initialised — call init() first',
    );
  });

  it('switching to Second Stage when locked throws error', async () => {
    const mod = await import('../../src/core/game-mode.js');
    mod.ActiveGameMode.init();
    expect(mod.ActiveGameMode.isUnlocked(mod.GameMode.SECOND_STAGE)).toBe(false);
    expect(() => mod.ActiveGameMode.setMode(mod.GameMode.SECOND_STAGE)).toThrow(
      'Second Stage is not unlocked — complete all Original missions first',
    );
  });

  it('setting mode while mission loading prevents switch (throws)', async () => {
    const mod = await import('../../src/core/game-mode.js');
    mod.ActiveGameMode.init();

    expect(() => mod.ActiveGameMode.setMode(mod.GameMode.SECOND_STAGE)).toThrow();

    expect(() => mod.ActiveGameMode.setMode(mod.GameMode.ORIGINAL)).not.toThrow();
  });

  it('recordMissionComplete caps at total missions', async () => {
    const mod = await import('../../src/core/game-mode.js');
    mod.ActiveGameMode.init();

    for (let i = 0; i < 20; i++) {
      mod.ActiveGameMode.recordMissionComplete(mod.GameMode.ORIGINAL);
    }
    expect(mod.ActiveGameMode.getMissionsCompleted()).toBe(10);
  });
});

// --- ActiveGameMode save data ---------------------------------------------------

describe('ActiveGameMode — save data', () => {
  beforeEach(() => {
    resetTestEnvironment();
  });

  it('getSaveData returns a copy of internal state', async () => {
    const mod = await import('../../src/core/game-mode.js');
    mod.ActiveGameMode.init();

    const save = mod.ActiveGameMode.getSaveData();
    expect(save.original.missionsCompleted).toBe(0);
    expect(save.secondStage.totalMissions).toBe(15);

    // Mutating the returned object should not affect internal state
    save.original.missionsCompleted = 999;
    expect(mod.ActiveGameMode.getMissionsCompleted()).toBe(0);
  });
});
