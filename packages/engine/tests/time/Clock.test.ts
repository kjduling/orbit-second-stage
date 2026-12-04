import { describe, it, expect } from 'vitest';
import { Clock } from '../../src/time/Clock.js';

const FIXED_DT = 1 / 60; // ~0.016667s

describe('Clock — fixed-timestep accumulator', () => {
  describe('construction', () => {
    it.each([
      ['default', undefined, FIXED_DT],
      ['custom (1/30)', 1 / 30, 1 / 30],
      ['zero clamped to default', 0, FIXED_DT],
      ['negative clamped to default', -1, FIXED_DT],
    ])('timestep: %s → %.5f', (_name, input, expected) => {
      const clock = new Clock(input as number);
      expect(clock.getDeltaT()).toBeCloseTo(expected, 5);
    });

    it('starts with zero accumulator and interpolation', () => {
      const clock = new Clock();
      expect(clock.getAccumulator()).toBe(0);
      expect(clock.getInterpolationFactor()).toBe(0);
    });
  });

  describe('tick — happy paths', () => {
    it.each([
      ['60 FPS', FIXED_DT, 60],
      ['30 FPS', FIXED_DT * 2, 30],
      ['120 FPS', FIXED_DT / 2, 120],
    ])('at %s (%.5f s/frame × %d iterations)', (_name, dt, iterations) => {
      const clock = new Clock();
      for (let i = 0; i < iterations; i++) {
        clock.tick(dt);
      }
      expect(clock.getAccumulator()).toBeLessThanOrEqual(FIXED_DT * 2);
    });

    it('interpolation factor is in [0, 1) range', () => {
      const clock = new Clock();
      clock.tick(FIXED_DT * 0.5);
      const interp = clock.getInterpolationFactor();
      expect(interp).toBeGreaterThanOrEqual(0);
      expect(interp).toBeLessThan(1);
    });
  });

  describe('isReady', () => {
    it.each([
      ['initial (zero accumulator)', 0, false],
      ['one full step', FIXED_DT, true],
      ['half step', FIXED_DT * 0.5, false],
      ['1.5 steps', FIXED_DT * 1.5, true],
      ['two steps', FIXED_DT * 2, true],
    ])('accumulator %.3f → isReady() = %s', (_name, dt, expected) => {
      const clock = new Clock();
      clock.tick(dt);
      expect(clock.isReady()).toBe(expected);
    });
  });

  describe('tick — sad paths', () => {
    it.each([
      ['large deltaT (2s)', 2, true],
      ['negative deltaT (-1)', -1, false],
      ['zero deltaT (unchanged)', 0, null],
      ['extremely large (100s)', 100, true],
    ])('%s: accumulator clamped', (_name, dt, expectClamped) => {
      const clock = new Clock();
      if (dt === 0) {
        clock.tick(FIXED_DT);
        clock.tick(0);
        expect(clock.getAccumulator()).toBeCloseTo(FIXED_DT, 10);
      } else {
        clock.tick(dt);
        if (expectClamped !== null) {
          expect(clock.getAccumulator()).toBeLessThanOrEqual(FIXED_DT * 2);
        } else {
          expect(clock.getAccumulator()).toBe(0);
        }
      }
    });

    it('tiny deltaT accumulates gradually without releasing', () => {
      const clock = new Clock();
      for (let i = 0; i < 60; i++) {
        clock.tick(FIXED_DT / 61);
      }
      expect(clock.getAccumulator()).toBeLessThan(FIXED_DT);
    });
  });

  describe('interpolation factor', () => {
    it.each([
      ['start', 0, 0],
      ['25% filled', FIXED_DT * 0.25, 0.25],
      ['50% filled (two ticks)', FIXED_DT * 0.5, 0.5],
      ['90% filled', FIXED_DT * 0.9, 0.9],
    ])('%s: factor ≈ %.2f', (_name, dt, expected) => {
      const clock = new Clock();
      clock.tick(dt);
      expect(clock.getInterpolationFactor()).toBeCloseTo(expected, 2);
    });

    it('clamps to 1 when accumulator reaches exactly one step', () => {
      const clock = new Clock();
      clock.tick(FIXED_DT * 0.9);
      clock.tick(FIXED_DT * 0.1);
      expect(clock.getInterpolationFactor()).toBe(1);
    });

    it('never exceeds 1 even with over-accumulation', () => {
      const clock = new Clock();
      clock.tick(FIXED_DT * 3);
      expect(clock.getInterpolationFactor()).toBeLessThanOrEqual(1);
    });
  });
});
