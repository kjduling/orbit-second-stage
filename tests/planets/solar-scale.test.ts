import { describe, it, expect } from 'vitest';
import {
  SOLAR_SCALE,
  PLANET_DISTANCES,
  kmToRadiusUnits,
  sunRadiusUnits,
  millionsKmToDistanceUnits,
  planetDistanceUnits,
} from '../../src/planets/SolarScale';

/**
 * Pure-function tests for the SolarScale module (Phase 1.3). The expected
 * values are transcribed from the original Orbit C source: orbit.h:911-912
 * (KM_TO_UNITS1/2) and planet.c:362-636 (per-body tables).
 */
describe('SolarScale', () => {
  describe('kmToRadiusUnits', () => {
    it('converts the solar radius to 116 game units (696,000 km / 6000)', () => {
      expect(kmToRadiusUnits(696_000)).toBe(116);
    });

    it('sunRadiusUnits() matches the original planet.c:362 value', () => {
      expect(sunRadiusUnits()).toBe(116);
    });

    it.each([
      ['zero', 0],
      ['negative', -5],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
      ['-Infinity', Number.NEGATIVE_INFINITY],
    ])('throws RangeError for %s', (_label, bad) => {
      expect(() => kmToRadiusUnits(bad)).toThrow(RangeError);
    });
  });

  describe('millionsKmToDistanceUnits', () => {
    it('converts Earth real distance via the original KM_TO_UNITS2', () => {
      // 149.6 / 0.006 ≈ 24,933 units — matches the original's realdistances mode.
      expect(millionsKmToDistanceUnits(149.6)).toBeCloseTo(24_933.33, 1);
    });

    it.each([
      ['zero', 0],
      ['negative', -1],
      ['NaN', Number.NaN],
      ['Infinity', Number.POSITIVE_INFINITY],
    ])('throws RangeError for %s', (_label, bad) => {
      expect(() => millionsKmToDistanceUnits(bad)).toThrow(RangeError);
    });
  });

  describe('planetDistanceUnits', () => {
    it('defaults to compressed mode (the original game default)', () => {
      expect(planetDistanceUnits('earth')).toBe(
        PLANET_DISTANCES.earth.compressedMillionKm / SOLAR_SCALE.kmToUnits2,
      );
    });

    it('returns real-mode distances when asked', () => {
      expect(planetDistanceUnits('earth', 'real')).toBeCloseTo(24_933.33, 1);
      // Neptune real: 4498 / 0.006 ≈ 749,667 units.
      expect(planetDistanceUnits('neptune', 'real')).toBeCloseTo(749_666.67, 0);
    });

    it('produces strictly increasing compressed distances Mercury → Neptune', () => {
      const order = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
      let previous = -1;
      for (const name of order) {
        const distance = planetDistanceUnits(name);
        expect(distance, `${name} must be farther than its predecessor`).toBeGreaterThan(previous);
        previous = distance;
      }
    });

    it('compresses every planet relative to its real distance', () => {
      for (const [name, entry] of Object.entries(PLANET_DISTANCES)) {
        expect(
          planetDistanceUnits(name, 'compressed'),
          `${name} compressed must be < real`,
        ).toBeLessThan(planetDistanceUnits(name, 'real'));
        expect(entry.compressedMillionKm).toBeLessThan(entry.realMillionKm);
      }
    });

    it('keeps the sun well inside Mercury orbit but dominant (readability check)', () => {
      // Sun radius 116 vs compressed Mercury orbit 965 ≈ 12% — the sun reads
      // as big and present without eating the inner system (plan §1.2).
      const ratio = sunRadiusUnits() / planetDistanceUnits('mercury');
      expect(ratio).toBeGreaterThan(0.05);
      expect(ratio).toBeLessThan(0.5);
    });

    it.each([['pluto'], [''], ['EARTH']])('throws for unknown name "%s"', (name) => {
      expect(() => planetDistanceUnits(name)).toThrow(/Unknown planet/);
    });

    it('the error message lists the valid keys', () => {
      expect(() => planetDistanceUnits('pluto')).toThrow(/mercury/);
    });
  });
});
