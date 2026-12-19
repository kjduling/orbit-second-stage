/**
 * Mission loader with mode-based path resolution, platform detection, and JSON schema validation.
 *
 * Resolves mission file paths based on the active game mode (Original vs Second Stage)
 * and the runtime platform (web/browser vs native/Electron). Validates mission files
 * against a JSON Schema using ajv before parsing.
 *
 * @module MissionLoader
 */

import { GameMode } from '@orbit-second-stage/engine';
import Ajv, { type ValidateFunction } from 'ajv';
import { accessSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Platform abstraction for mission file access.
 * Web platforms use URL fetch; native platforms use filesystem APIs.
 */
export enum MissionPlatform {
  /** Browser/web environment — uses HTTP(S) URL fetch. */
  Web = 'web',
  /** Native/Electron environment — uses Node.js filesystem APIs. */
  Native = 'native',
}

/**
 * Detect the current runtime platform.
 * Checks for browser globals first, then falls back to Node.js detection.
 */
export function detectPlatform(): MissionPlatform {
  // Browser check: window and document exist, but not in Electron renderer
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    // Electron renderer has process.versions.electron or similar
    if (typeof process !== 'undefined' && process.versions?.electron) {
      return MissionPlatform.Native;
    }
    return MissionPlatform.Web;
  }

  // Node.js / Electron main process
  if (typeof process !== 'undefined' && process.versions?.node) {
    return MissionPlatform.Native;
  }

  // Fallback — assume web for safety
  return MissionPlatform.Web;
}

/**
 * Map a GameMode to its mission directory name.
 */
function modeToDirectory(mode: GameMode): string {
  switch (mode) {
    case GameMode.ORIGINAL:
      return 'original';
    case GameMode.SECOND_STAGE:
      return 'second-stage';
    default: {
      // Exhaustive check — TypeScript should catch this, but runtime safety net
      const unknownMode = mode as GameMode;
      throw new Error(`Unknown game mode: ${unknownMode}`);
    }
  }
}

/**
 * Resolve a mission file path based on game mode and platform.
 *
 * @param missionName — Mission filename (e.g., 'train01.json')
 * @param mode — Active game mode (determines which mission set to use)
 * @param platform — Runtime platform (web uses URL, native uses filesystem path)
 * @returns Resolved path or URL for the mission file
 *
 * @example
 * ```ts
 * // Web: '/data/missions/original/train01.json'
 * resolveMissionPath('train01.json', GameMode.ORIGINAL, MissionPlatform.Web);
 *
 * // Native: 'data/missions/original/train01.json'
 * resolveMissionPath('train01.json', GameMode.ORIGINAL, MissionPlatform.Native);
 * ```
 */
export function resolveMissionPath(
  missionName: string,
  mode: GameMode,
  platform: MissionPlatform = detectPlatform(),
): string {
  const directory = modeToDirectory(mode);
  const basePath = `data/missions/${directory}`;

  if (platform === MissionPlatform.Web) {
    // Web: return URL path (relative to server root)
    return `/${basePath}/${missionName}`;
  }

  // Native: return filesystem path (relative to app root or absolute)
  return `${basePath}/${missionName}`;
}

/**
 * List all available missions for a given game mode.
 * Native platforms scan the filesystem; web platforms require a manifest or pre-configured list.
 *
 * @param mode — Game mode to list missions for
 * @param platform — Runtime platform
 * @returns Array of mission filenames (without paths)
 *
 * Note: Web implementation requires a mission manifest or static asset listing.
 * For now, returns an empty array on web; native uses fs.readdirSync().
 */
export function listAvailableMissions(
  mode: GameMode,
  platform: MissionPlatform = detectPlatform(),
): string[] {
  if (platform === MissionPlatform.Native) {
    // Native: scan filesystem
    try {
      const directory = modeToDirectory(mode);
      const missionDir = join(process.cwd(), 'data', 'missions', directory);

      if (!existsSync(missionDir)) {
        return [];
      }

      return readdirSync(missionDir)
        .filter((file: string) => file.endsWith('.json'))
        .sort();
    } catch (error) {
      console.error('Failed to list missions:', error);
      return [];
    }
  }

  // Web: would need a manifest.json or similar — not implemented yet
  // For now, return empty array (web clients should know mission names upfront)
  console.warn('listAvailableMissions() not yet implemented for web platform');
  return [];
}

/**
 * Mission data structure matching the JSON schema
 * (data/missions/mission.schema.json).
 */
export interface MissionData {
  /** Mission display name. */
  name: string;
  /** Briefing text lines displayed to the player. */
  briefing: string[];
  /** Player ship spawn state. */
  playerStart: {
    /** Start position [x, y, z] in Y-up coordinates. */
    position: [number, number, number];
    /** Player ship model file (GLTF/GLB). */
    model: string;
    /** Player ship name. */
    name: string;
  };
  /** Target objects (ships, stations, planets) in the mission. */
  targets: TargetDef[];
  /** Waypoint positions [x, y, z] for navigation. */
  waypoints?: [number, number, number][];
  /** Mission events (triggers and actions). */
  events?: EventDef[];
  /** Reference point for object/player positioning. */
  cursor?: CursorDef;
  /** Planet property modifications applied when the mission loads. */
  planetMods?: PlanetModDef[];
  /** Other mission files to include (resolved before parsing). */
  includes?: string[];
  /** Enable verbose mission loading logs. */
  verbose?: boolean;
}

/** A target object (ship, station) defined in the mission file. */
export interface TargetDef {
  /** Unique identifier for targeting/events. */
  name: string;
  /** Model file (GLTF/GLB) from the models/ directory. */
  model: string;
  /** Points awarded on destruction. */
  score: number;
  /** AI behavior strategy ('Sit*' hold position, 'Hunt*' pursue, or 'DoNothing'). */
  strategy: 'Sit1' | 'Sit2' | 'Sit3' | 'Sit4' | 'Hunt1' | 'Hunt2' | 'Hunt3' | 'Hunt4' | 'DoNothing';
  /** True = allied, false = enemy. */
  friendly: boolean;
  /** Initially hidden from view (default false). */
  hidden?: boolean;
  /** Weapon index (defaults to spare/enemy weapons). */
  weaponIndex?: number;
  /** Maximum shield capacity. */
  maxShields?: number;
  /** Shield regeneration rate. */
  shieldRegen?: number;
  /** Rotation speed multiplier. */
  turnRate?: number;
  /** Maximum forward velocity. */
  speed?: number;
  /** Not shown on radar or with name labels (default false). */
  invisible?: boolean;
  /** Target position [x, y, z] relative to the cursor. */
  position?: [number, number, number];
}

/** A trigger/action pair scripted in the mission file. */
export interface EventDef {
  /** Optional event identifier. */
  name?: string;
  /** What triggers this event. */
  trigger: 'Approach' | 'Depart' | 'True' | 'Score' | 'Destroy' | 'Alarm' | 'StopNear' | 'Shields';
  /** Parameter for the trigger (distance, score value, target name, etc.). */
  triggerValue?: number | string;
  /** Initial state — true = enabled (default true). */
  enabled?: boolean;
  /** What happens when triggered. */
  action:
    | 'Message'
    | 'Hide'
    | 'Unhide'
    | 'Destroy'
    | 'Score'
    | 'Enable'
    | 'Disable'
    | 'Stop'
    | 'LoadMission'
    | 'Boom'
    | 'Flash'
    | 'MoveObject'
    | 'MovePlayer'
    | 'MovePlanet'
    | 'HidePlanet'
    | 'UnhidePlanet'
    | 'Betray';
  /** Parameter for the action (message text, target name, points, etc.). */
  actionValue?: number | string;
}

/** Reference point for object/player positioning. */
export interface CursorDef {
  /** Planet or object name to reference. */
  name: string;
  /** X offset from the referenced object. */
  offsetX?: number;
  /** Y offset from the referenced object. */
  offsetY?: number;
  /** Z offset from the referenced object. */
  offsetZ?: number;
}

/** A planet property modification applied when the mission loads. */
export interface PlanetModDef {
  /** Planet to modify. */
  name: string;
  /** Rename the planet. */
  newName?: string;
  /** Move the planet to the cursor position. */
  reposition?: boolean;
  /** Hide this planet. */
  hidden?: boolean;
  /** Change texture map (PNG/WebP). */
  texture?: string;
  /** Set axial tilt (degrees). */
  oblicity?: number;
  /** Set radius (km, auto-converted via SolarScale). */
  radius?: number;
}

/**
 * Mission file content with metadata.
 */
export interface MissionFile {
  /** Parsed mission data. */
  data: MissionData;
  /** Resolved path or URL the content was loaded from. */
  source: string;
  /** Game mode this mission belongs to. */
  mode: GameMode;
}

/**
 * JSON Schema validator instance (lazy-loaded).
 */
let schemaValidator: ValidateFunction | null = null;

/**
 * Load and compile the mission JSON schema.
 * Called once on first validation attempt.
 */
function getSchemaValidator(): ValidateFunction {
  if (schemaValidator) {
    return schemaValidator;
  }

  const ajv = new Ajv({ allErrors: true, verbose: true });
  const schemaPath = join(process.cwd(), 'data', 'missions', 'mission.schema.json');
  const schema = JSON.parse(readFileSync(schemaPath, 'utf-8'));
  schemaValidator = ajv.compile(schema);
  return schemaValidator;
}

/**
 * Validate mission data against the JSON schema.
 *
 * @param data — Mission data to validate
 * @throws Error if validation fails with descriptive error messages
 */
export function validateMission(data: unknown): asserts data is MissionData {
  const validate = getSchemaValidator();

  if (!validate(data)) {
    const errors = validate.errors
      ?.map((err) => `${err.instancePath || '/'} ${err.message}`)
      .join('\n');
    throw new Error(`Mission validation failed:\n${errors}`);
  }
}

/**
 * Load a mission file's content and validate it.
 *
 * @param missionName — Mission filename (e.g., 'train01.json')
 * @param mode — Active game mode
 * @param platform — Runtime platform
 * @returns Promise resolving to mission data and metadata
 * @throws Error if the mission file cannot be loaded or fails validation
 *
 * @example
 * ```ts
 * const mission = await loadMission('train01.json', GameMode.ORIGINAL);
 * console.log(mission.data.name); // "Training Mission 01"
 * console.log(mission.source);    // '/data/missions/original/train01.json' or 'data/missions/original/train01.json'
 * ```
 */
export async function loadMission(
  missionName: string,
  mode: GameMode,
  platform: MissionPlatform = detectPlatform(),
): Promise<MissionFile> {
  const source = resolveMissionPath(missionName, mode, platform);
  const content =
    platform === MissionPlatform.Web
      ? await fetchMissionText(source, missionName)
      : readMissionText(source, missionName, mode);

  const data = parseMissionJson(content, missionName);
  validateMission(data);

  return { data, source, mode };
}

/** Fetch raw mission text from a web URL, wrapping failures in a descriptive error. */
async function fetchMissionText(source: string, missionName: string): Promise<string> {
  try {
    const response = await fetch(source);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.text();
  } catch (error) {
    throw loadFailure(missionName, source, error);
  }
}

/** Read raw mission text from the native filesystem, with an available-missions hint on miss. */
function readMissionText(source: string, missionName: string, mode: GameMode): string {
  const absolutePath = join(process.cwd(), source);

  // Check if file exists before attempting to read.
  try {
    accessSync(absolutePath);
  } catch {
    throw new Error(`Mission file not found: ${absolutePath}\n${describeAvailableMissions(mode)}`);
  }

  try {
    return readFileSync(absolutePath, 'utf-8');
  } catch (error) {
    throw loadFailure(missionName, source, error);
  }
}

/** Parse mission text as JSON, wrapping syntax errors in a descriptive error. */
function parseMissionJson(content: string, missionName: string): unknown {
  try {
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`Failed to parse mission '${missionName}' as JSON: ${describeError(error)}`);
  }
}

/** Build the "file not found" hint listing missions available for the mode. */
function describeAvailableMissions(mode: GameMode): string {
  const available = listAvailableMissions(mode, MissionPlatform.Native);
  return available.length > 0
    ? `Available missions: ${available.join(', ')}`
    : 'No missions found in this mode.';
}

/** Wrap any load failure in a consistent descriptive error. */
function loadFailure(missionName: string, source: string, error: unknown): Error {
  return new Error(
    `Failed to load mission '${missionName}' from ${source}: ${describeError(error)}`,
  );
}

/**
 * Convert an unknown caught value into a human-readable message.
 *
 * Handles all common cases to avoid '[object Object]' in error messages
 * (SonarQube typescript:S6551):
 * - Error instances: use .message
 * - Objects with a message property: use that
 * - Plain objects: JSON.stringify for readability
 * - Primitives: String() is safe
 */
function describeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null) {
    // Check for objects with a message property (e.g. custom error-like objects)
    if ('message' in error && typeof (error as { message: unknown }).message === 'string') {
      return (error as { message: string }).message;
    }
    // Plain objects: serialize for readability instead of '[object Object]'
    try {
      return JSON.stringify(error);
    } catch {
      return Object.prototype.toString.call(error);
    }
  }
  // At this point, error is definitely a primitive (string, number, boolean, null, undefined, symbol, bigint)
  // Use explicit type assertion to satisfy SonarQube S6551
  return String(error as string | number | boolean | null | undefined | symbol | bigint);
}
