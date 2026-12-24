/**
 * Pure-math tests for the starfield formulas (implementation_plan.md, Render
 * layer → Starfield): catalog parsing, RA/Dec→vector conversion, magnitude
 * mapping, view-cone culling, and the constant-apparent-size quad formula.
 * No Babylon scene needed — these are plain functions (StarMath.ts).
 */
import { describe, it, expect } from 'vitest';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import catalogRaw from '../../data/starfield/stars.csv?raw';
import {
  parseStarCatalog,
  raDecToUnitVector,
  magnitudeToBrightness,
  magnitudeToColor,
  computeVisibleStarIndices,
  starQuadHalfSize,
  STARFIELD_CONSTANTS,
} from '../../src/render/StarMath.js';

describe('parseStarCatalog', () => {
  it('skips comments and blanks, preserves order, parses rows', () => {
    const raw = [
      '# provenance header',
      '# another comment',
      '',
      '10.5,20.25,3.5',
      '200.125,-45.5,7.25',
    ].join('\n');

    expect(parseStarCatalog(raw)).toEqual([
      { raDeg: 10.5, decDeg: 20.25, magnitude: 3.5 },
      { raDeg: 200.125, decDeg: -45.5, magnitude: 7.25 },
    ]);
  });

  it('clamps out-of-range magnitudes and drops unparseable rows (sad path)', () => {
    const raw = [
      '10,20,99', // above max → clamped to magnitudeMax
      '30,40,-5', // below min → clamped to magnitudeMin
      '50,60,abc', // unparseable magnitude → dropped
      '70,80', // missing magnitude → dropped
      'xx,20,3', // unparseable RA → dropped
      '10,20,4', // valid
    ].join('\n');

    expect(parseStarCatalog(raw)).toEqual([
      { raDeg: 10, decDeg: 20, magnitude: STARFIELD_CONSTANTS.magnitudeMax },
      { raDeg: 30, decDeg: 40, magnitude: STARFIELD_CONSTANTS.magnitudeMin },
      { raDeg: 10, decDeg: 20, magnitude: 4 },
    ]);
  });

  it('parses the bundled catalog to 65K+ stars', () => {
    const stars = parseStarCatalog(catalogRaw);
    expect(stars.length).toBeGreaterThanOrEqual(65_000);
  });
});

describe('raDecToUnitVector', () => {
  it('maps the equator/prime meridian, RA=90, and the north pole as expected', () => {
    // toBeCloseTo per component: cos(π/2) is 6.1e-17, not exactly 0.
    const [x0, y0, z0] = raDecToUnitVector(0, 0);
    expect(x0).toBeCloseTo(1, 10);
    expect(y0).toBeCloseTo(0, 10);
    expect(z0).toBeCloseTo(0, 10);
    const [x90, y90, z90] = raDecToUnitVector(90, 0);
    expect(x90).toBeCloseTo(0, 10);
    expect(y90).toBeCloseTo(0, 10);
    expect(z90).toBeCloseTo(1, 10);
    const [xp, yp, zp] = raDecToUnitVector(0, 90);
    expect(xp).toBeCloseTo(0, 10);
    expect(yp).toBeCloseTo(1, 10);
    expect(zp).toBeCloseTo(0, 10);
  });

  it('produces unit vectors for arbitrary inputs', () => {
    let state = 0x57ea2;
    const next = (): number => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 0x100000000;
    };
    for (let i = 0; i < 50; i += 1) {
      const [x, y, z] = raDecToUnitVector(
        next() * 360,
        (Math.asin(2 * next() - 1) * 180) / Math.PI,
      );
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 10);
    }
  });
});

describe('magnitude mapping', () => {
  const minMag = 1.905; // brightest star in the bundled Tycho-2 subset
  const maxMag = STARFIELD_CONSTANTS.denseMagnitudeMax;

  it('brightest magnitude maps to brightness 1 and color RGB(1,1,1)', () => {
    expect(magnitudeToBrightness(minMag, minMag, maxMag)).toBeCloseTo(1, 10);
    const color = magnitudeToColor(minMag, minMag, maxMag);
    expect(color.r).toBeCloseTo(1, 10);
    expect(color.g).toBeCloseTo(1, 10);
    expect(color.b).toBeCloseTo(1, 10);
  });

  it('dimmest magnitude maps to the 0.2 brightness floor with a reddish tint', () => {
    expect(magnitudeToBrightness(maxMag, minMag, maxMag)).toBeCloseTo(0.2, 10);
    const color = magnitudeToColor(maxMag, minMag, maxMag);
    expect(color.r).toBeGreaterThan(color.g);
    expect(color.g).toBeGreaterThan(color.b);
  });

  it('brightness is strictly monotonic as stars dim', () => {
    const mags = [2, 3, 4, 5, 6, 7, 8];
    for (let i = 1; i < mags.length; i += 1) {
      expect(magnitudeToBrightness(mags[i], minMag, maxMag)).toBeLessThan(
        magnitudeToBrightness(mags[i - 1], minMag, maxMag),
      );
    }
  });

  it('clamps magnitudes outside the range and handles a degenerate range', () => {
    expect(magnitudeToBrightness(-5, minMag, maxMag)).toBeCloseTo(1, 10);
    expect(magnitudeToBrightness(99, minMag, maxMag)).toBeCloseTo(0.2, 10);
    // All-equal magnitudes: range <= 0 normalizes to t=0 (white/bright).
    const color = magnitudeToColor(5, 5, 5);
    expect(color.r).toBeCloseTo(1, 10);
  });
});

describe('computeVisibleStarIndices', () => {
  // Three unit directions: +X (front), -X (behind), +Y (side).
  const directions = Float32Array.from([1, 0, 0, -1, 0, 0, 0, 1, 0]);

  it('keeps only stars inside the view cone, in array order', () => {
    const visible = computeVisibleStarIndices(directions, new Vector3(1, 0, 0), 0.5);
    expect(Array.from(visible)).toEqual([0]);
  });

  it('returns everything when culling is disabled (cosLimit <= -1)', () => {
    const visible = computeVisibleStarIndices(directions, new Vector3(1, 0, 0), -1);
    expect(Array.from(visible)).toEqual([0, 1, 2]);
  });

  it('returns everything for a zero-length forward (degenerate camera)', () => {
    const visible = computeVisibleStarIndices(directions, Vector3.Zero(), 0.5);
    expect(Array.from(visible)).toEqual([0, 1, 2]);
  });

  it('honors the density range without touching stars outside it', () => {
    const visible = computeVisibleStarIndices(directions, new Vector3(1, 0, 0), -1, 1, 2);
    expect(Array.from(visible)).toEqual([1]);
  });
});

describe('starQuadHalfSize', () => {
  it('matches the closed-form projection math', () => {
    // fov = π/2 ⇒ tan(π/4) = 1: halfSize = R·px/H = 500·2/1000 = 1.
    expect(starQuadHalfSize(Math.PI / 2, 500, 2, 1000)).toBeCloseTo(1, 10);
  });

  it('grows with FOV and target px, shrinks with viewport height', () => {
    const base = starQuadHalfSize(0.8, 500, 2, 900);
    expect(starQuadHalfSize(1.2, 500, 2, 900)).toBeGreaterThan(base);
    expect(starQuadHalfSize(0.8, 500, 4, 900)).toBeCloseTo(base * 2, 10);
    expect(starQuadHalfSize(0.8, 500, 2, 1800)).toBeCloseTo(base / 2, 10);
  });

  it('stays finite for degenerate FOV/height inputs (sad path)', () => {
    // tan() diverges at fov = π and the height guard covers a zero viewport.
    expect(Number.isFinite(starQuadHalfSize(Math.PI, 500, 2, 900))).toBe(true);
    expect(Number.isFinite(starQuadHalfSize(0, 500, 2, 0))).toBe(true);
    expect(starQuadHalfSize(0.8, 500, 2, 0)).toBeGreaterThan(0);
  });
});
