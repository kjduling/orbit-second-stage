import { describe, it, expect } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import {
  createHud,
  Hud,
  projectBlipToRadar,
  HUD_CONSTANTS,
  measureMonospaceText,
  hudClusterHalfWidth,
} from '../../src/hud/Hud';
import { clamp01, emptyHudState } from '../../src/hud/HudState';

/**
 * Unit tests for the first-pass Babylon GUI HUD.
 *
 * Covers the pure radar projection math, the HudState helpers, and the full
 * create/update/dispose lifecycle under NullEngine (no canvas required).
 * Visual fidelity is verified separately via `npm run shot` — see AGENTS.md.
 */

describe('projectBlipToRadar', () => {
  const radius = 100;
  const range = 1_000;

  it('places a target directly ahead at the top of the radar', () => {
    // Heading 0 = +Z forward; a blip one full range ahead maps to y = -radius.
    const p = projectBlipToRadar(0, range, 0, range, radius);
    expect(p).not.toBeNull();
    expect(p!.x).toBeCloseTo(0);
    expect(p!.y).toBeCloseTo(-radius);
  });

  it('places a target behind at the bottom of the radar', () => {
    const p = projectBlipToRadar(0, -range, 0, range, radius);
    expect(p!.y).toBeCloseTo(radius);
  });

  it('scales offsets proportionally to range', () => {
    // Half a range ahead → half the radius up.
    const p = projectBlipToRadar(0, range / 2, 0, range, radius);
    expect(p!.y).toBeCloseTo(-radius / 2);
  });

  it('rotates with the player heading so forward stays up', () => {
    // With heading = π/2 the world +X axis becomes "forward".
    const p = projectBlipToRadar(range, 0, Math.PI / 2, range, radius);
    expect(p!.x).toBeCloseTo(0);
    expect(p!.y).toBeCloseTo(-radius);
  });

  it('maps a target to the right when heading is zero', () => {
    const p = projectBlipToRadar(range, 0, 0, range, radius);
    expect(p!.x).toBeCloseTo(radius);
    expect(p!.y).toBeCloseTo(0);
  });
});

describe('HudState helpers', () => {
  it('clamp01 clamps into [0, 1] and coerces NaN to 0', () => {
    expect(clamp01(-5)).toBe(0);
    expect(clamp01(0.5)).toBe(0.5);
    expect(clamp01(7)).toBe(1);
    expect(clamp01(Number.NaN)).toBe(0);
  });

  it('emptyHudState returns a zeroed baseline with full shields', () => {
    const state = emptyHudState();
    expect(state.throttle).toBe(0);
    expect(state.shield).toBe(1);
    expect(state.velocityKms).toBe(0);
    expect(state.weaponName).toBe('');
    expect(state.briefing).toBe('');
    expect(state.blips).toHaveLength(0);
  });
});

describe('measureMonospaceText', () => {
  it('falls back to a constant monospace advance when canvas measurement is unavailable', () => {
    // jsdom has no OffscreenCanvas, so the deterministic fallback path runs:
    // chars × fallbackCharAdvanceEm × fontSize.
    const width = measureMonospaceText('PhotonRay', 20);
    expect(width).toBeCloseTo(9 * HUD_CONSTANTS.fallbackCharAdvanceEm * 20);
  });

  it('scales linearly with character count and font size', () => {
    expect(measureMonospaceText('abc', 40)).toBeCloseTo(2 * measureMonospaceText('abc', 20));
    expect(measureMonospaceText('abcd', 20) / measureMonospaceText('abc', 20)).toBeCloseTo(4 / 3);
  });
});

describe('hudClusterHalfWidth', () => {
  it('is positive and grows with the radar diameter', () => {
    const small = hudClusterHalfWidth(100);
    const large = hudClusterHalfWidth(400);
    expect(small).toBeGreaterThan(0);
    expect(large).toBeGreaterThan(small);
  });

  it('reserves room for the text readouts beyond the bars', () => {
    // Half-width must exceed radar radius + gap + bar width at any diameter —
    // otherwise the fit loop would let readouts run off-screen.
    const d = 300;
    const k = HUD_CONSTANTS;
    const barsOnly = d / 2 + d * k.barGapFraction + Math.max(8, d * k.barWidthFraction);
    expect(hudClusterHalfWidth(d)).toBeGreaterThan(barsOnly + k.textGapPx);
  });
});

describe('Hud lifecycle (NullEngine)', () => {
  it('creates, updates with blips, and disposes without error', () => {
    const engine = new NullEngine();
    const scene = new Scene(engine);

    const hud = createHud(scene);
    expect(hud.mesh).toBeNull(); // GUI overlay — no scene mesh anymore

    // A representative frame: planets on the radar, forward velocity, weapon.
    hud.setHeading(0);
    hud.update({
      ...emptyHudState(),
      velocityKms: 257,
      weaponName: 'PhotonRay',
      blips: [
        { color: HUD_CONSTANTS.colors.blipPlanet, x: 0, z: 1_000 },
        { color: '#ff3030', x: -500, z: 200 },
      ],
    });

    // Negative velocity flips the readout to backward (red) — just prove the
    // update path tolerates it; colors are verified visually via screenshots.
    hud.update({ ...emptyHudState(), velocityKms: -120 });

    // Out-of-range blips and empty states must not throw.
    hud.update({
      ...emptyHudState(),
      blips: [{ color: '#4b70dd', x: 999_999, z: 999_999 }],
    });

    expect(() => hud.dispose()).not.toThrow();
    // dispose() is idempotent.
    expect(() => hud.dispose()).not.toThrow();

    scene.dispose();
    engine.dispose();
  });

  it('update() before create() is a safe no-op', () => {
    const hud = new Hud();
    expect(() => hud.update(emptyHudState())).not.toThrow();
    expect(() => hud.dispose()).not.toThrow();
    expect(hud.mesh).toBeNull();
  });
});
