/**
 * Solar-system scale — the single source of truth for km ↔ game-unit conversion.
 *
 * Ported from the original Orbit C source (~/Dev/orbit):
 *   - orbit.h:911-912 — KM_TO_UNITS1 (radii) and KM_TO_UNITS2 (distances)
 *   - planet.c:362-636 — per-body radii/distances with the `realdistances` toggle
 *
 * The original game shipped TWO scales: body radii use km/6000 while orbital
 * distances use (millions of km)/0.006, and its default layout compresses the
 * outer planets' orbits further still (hand-tuned round numbers, roughly 1/10
 * of real for the inner planets). See implementation_plan.md §1.2 for the full
 * rationale and design/interstellar_travel_design_notes.md §3 for how this is
 * the proto-lineage of Second Stage's travel-regime model.
 */

/** Distance mode: 'compressed' (original game default) or 'real' (1:1-ish). */
export type DistanceMode = 'compressed' | 'real';

/** Scale constants, named after their original C counterparts. */
export const SOLAR_SCALE = {
  /** Radii: units = km / kmToUnits1. Original: orbit.h:911 (KM_TO_UNITS1). */
  kmToUnits1: 6000,
  /** Distances: units = (millions of km) / kmToUnits2. Original: orbit.h:912 (KM_TO_UNITS2). */
  kmToUnits2: 0.006,
  /** IAU nominal solar radius, rounded as in planet.c:362 (696000). */
  sunRadiusKm: 696_000,
} as const;

/** One body's orbital distance entry, in millions of km, per mode. */
export interface BodyDistance {
  /** Real semi-major axis (millions of km). */
  realMillionKm: number;
  /** Original game's compressed value (millions of km) — planet.c tables. */
  compressedMillionKm: number;
}

/**
 * Compressed/real orbital distances for the eight planets, keyed by lowercase
 * name. Values transcribed from planet.c:373-636 (`realdistances ? real :
 * compressed`). Note: the original source lists Mercury's real distance as
 * 50.79 — an apparent digit transposition of the correct 57.9; we use 57.9.
 */
export const PLANET_DISTANCES: Readonly<Record<string, BodyDistance>> = {
  mercury: { realMillionKm: 57.9, compressedMillionKm: 5.79 },
  venus: { realMillionKm: 108.2, compressedMillionKm: 10.82 },
  earth: { realMillionKm: 149.6, compressedMillionKm: 14.96 },
  mars: { realMillionKm: 227.9, compressedMillionKm: 22.79 },
  jupiter: { realMillionKm: 778.4, compressedMillionKm: 50.0 },
  saturn: { realMillionKm: 1427, compressedMillionKm: 75.0 },
  uranus: { realMillionKm: 2871, compressedMillionKm: 100.0 },
  neptune: { realMillionKm: 4498, compressedMillionKm: 125.0 },
};

/** Throws RangeError unless the value is a finite positive number. */
function requirePositiveFinite(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${label} must be a finite positive number, got ${value}`);
  }
}

/** Converts a physical radius in km to game units (original: km / KM_TO_UNITS1). */
export function kmToRadiusUnits(km: number): number {
  requirePositiveFinite(km, 'radius in km');
  return km / SOLAR_SCALE.kmToUnits1;
}

/** The sun's radius in game units — 696,000 km / 6000 = 116 (planet.c:362). */
export function sunRadiusUnits(): number {
  return kmToRadiusUnits(SOLAR_SCALE.sunRadiusKm);
}

/** Converts an orbital distance in millions of km to game units. */
export function millionsKmToDistanceUnits(millionKm: number): number {
  requirePositiveFinite(millionKm, 'distance in millions of km');
  return millionKm / SOLAR_SCALE.kmToUnits2;
}

/**
 * A planet's orbital distance in game units for the given mode (default:
 * 'compressed', matching the original game's default `realdistances = 0`).
 * Throws for unknown planet names.
 */
export function planetDistanceUnits(name: string, mode: DistanceMode = 'compressed'): number {
  const entry = PLANET_DISTANCES[name];
  if (!entry) {
    throw new Error(
      `Unknown planet "${name}" — valid keys: ${Object.keys(PLANET_DISTANCES).join(', ')}`,
    );
  }
  return millionsKmToDistanceUnits(
    mode === 'real' ? entry.realMillionKm : entry.compressedMillionKm,
  );
}
