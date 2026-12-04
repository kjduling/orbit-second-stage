/**
 * Game mode selection and save tracking.
 *
 * Orbit supports two game modes — Original and Second Stage — that share the
 * same core engine but present different mission sets, ships, weapons, and HUD
 * elements. The `ActiveGameMode` singleton tracks which mode is currently
 * active, whether Second Stage is unlocked (after completing all Original
 * missions), and persists save state across sessions.
 *
 * @module game-mode
 */

/** Valid game modes. */
export enum GameMode {
  /** Classic mission set — the original Orbit experience. */
  ORIGINAL = 'original',
  /** Expanded mission set — unlocked after completing all Original missions. */
  SECOND_STAGE = 'second-stage',
}

/** Saved progress for a single game mode. */
export interface ModeSaveData {
  /** Number of missions completed in this mode. */
  missionsCompleted: number;
  /** Total number of missions available in this mode. */
  totalMissions: number;
}

/** Full save data keyed by game mode. */
export interface GameSaveData {
  original: ModeSaveData;
  secondStage: ModeSaveData;
}

const SAVE_KEY = 'orbit-save-data';
const MODE_KEY = 'orbit-active-mode';
const DEFAULT_ORIGINAL_MISSIONS = 10;
const DEFAULT_SECOND_STAGE_MISSIONS = 15;

/** Internal state — not exposed publicly. */
let _activeMode: GameMode | null = null;
let _isInitialized = false;
let _saveData: GameSaveData = {
  original: { missionsCompleted: 0, totalMissions: DEFAULT_ORIGINAL_MISSIONS },
  secondStage: { missionsCompleted: 0, totalMissions: DEFAULT_SECOND_STAGE_MISSIONS },
};

/**
 * Active game mode singleton.
 *
 * Provides a global accessor for the current game mode, mode switching with
 * unlock gating, and save/load persistence via localStorage. Systems query
 * this at initialization to configure their behaviour; mode changes trigger
 * entity reinitialisation via EventBus.
 */
export const ActiveGameMode = {
  /**
   * Initialise the singleton from persisted save data (called once at boot).
   */
  init(): void {
    if (_isInitialized) return;

    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GameSaveData;
        if (parsed?.original && parsed?.secondStage) {
          _saveData = parsed;
        }
      }
    } catch {
      // Corrupt save data — fall back to defaults.
    }

    // Restore active mode from persisted state.
    try {
      const modeRaw = localStorage.getItem(MODE_KEY);
      if (modeRaw === GameMode.SECOND_STAGE) {
        _activeMode = GameMode.SECOND_STAGE;
      } else {
        _activeMode = GameMode.ORIGINAL;
      }
    } catch {
      _activeMode = GameMode.ORIGINAL;
    }

    _isInitialized = true;
  },

  /**
   * Returns the currently active game mode.
   * @throws Error if called before `init()`.
   */
  getMode(): GameMode {
    if (!_isInitialized) {
      throw new Error('ActiveGameMode not initialised — call init() first');
    }
    return _activeMode!;
  },

  /**
   * Switch the active game mode.
   * @param mode — The mode to switch to.
   * @throws Error if the mode is invalid or Second Stage is not unlocked.
   */
  setMode(mode: GameMode): void {
    if (!_isInitialized) {
      throw new Error('ActiveGameMode not initialised — call init() first');
    }

    if (mode === GameMode.SECOND_STAGE && !this.isUnlocked(GameMode.SECOND_STAGE)) {
      throw new Error('Second Stage is not unlocked — complete all Original missions first');
    }

    _activeMode = mode;
    this._persist();
  },

  /**
   * Check whether a given mode is accessible.
   * - ORIGINAL is always accessible.
   * - SECOND_STAGE requires all Original missions to be completed,
   *   OR any save data already existing for Second Stage (player has progressed far enough).
   */
  isUnlocked(mode: GameMode): boolean {
    if (mode === GameMode.ORIGINAL) return true;
    // Player can always return to Second Stage once they've saved progress there.
    if (_saveData.secondStage.missionsCompleted > 0) return true;
    return _saveData.original.missionsCompleted >= _saveData.original.totalMissions;
  },

  /**
   * Record completion of a mission in the given mode.
   * @param mode — The game mode in which the mission was completed.
   */
  recordMissionComplete(mode: GameMode): void {
    if (mode === GameMode.ORIGINAL) {
      _saveData.original.missionsCompleted = Math.min(
        _saveData.original.missionsCompleted + 1,
        _saveData.original.totalMissions,
      );
    } else {
      _saveData.secondStage.missionsCompleted = Math.min(
        _saveData.secondStage.missionsCompleted + 1,
        _saveData.secondStage.totalMissions,
      );
    }
    this._persist();
  },

  /**
   * Returns the number of missions completed in the current mode.
   */
  getMissionsCompleted(): number {
    const mode = this.getMode();
    return mode === GameMode.ORIGINAL
      ? _saveData.original.missionsCompleted
      : _saveData.secondStage.missionsCompleted;
  },

  /**
   * Returns the total missions available in the current mode.
   */
  getTotalMissions(): number {
    const mode = this.getMode();
    return mode === GameMode.ORIGINAL
      ? _saveData.original.totalMissions
      : _saveData.secondStage.totalMissions;
  },

  /**
   * Returns the save data for all modes.
   */
  getSaveData(): GameSaveData {
    return {
      original: { ..._saveData.original },
      secondStage: { ..._saveData.secondStage },
    };
  },

  // -- private helpers -------------------------------------------------------

  _persist(): void {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(_saveData));
      localStorage.setItem(MODE_KEY, _activeMode!);
    } catch {
      // Storage full or unavailable — best effort.
    }
  },
};
