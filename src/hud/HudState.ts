/**
 * HUD state — the plain-data snapshot the HUD renders from.
 *
 * First-pass HUD scaffolding: the game systems (flight model, shields,
 * weapons) do not exist yet, so OrbitGameStage feeds this with placeholder
 * values. Phase 7 tickets replace the feed with real ECS reads; the HUD
 * renderer itself should not need to change.
 */

/** One blip on the radar, already classified for coloring. */
export interface RadarBlip {
  /** Blip color — red = enemy, green = friendly, blue = planet, cyan = moon. */
  color: string;
  /** Offset from the player in game units (XZ plane), world frame. */
  x: number;
  z: number;
}

/** Everything the HUD draws for one frame. */
export interface HudState {
  /** Throttle level, 0..1 — left vertical bar fill. */
  throttle: number;
  /** Shield fraction, 0..1 — right vertical bar fill (color-coded by renderer). */
  shield: number;
  /** Signed speed in km/s — positive = forward (green), negative = backward (red). */
  velocityKms: number;
  /** Current weapon display name (bottom-right, purple when ready). */
  weaponName: string;
  /** Center-screen orange briefing text; empty string hides the overlay. */
  briefing: string;
  /** Radar blips to plot (targets, planets, moons). */
  blips: readonly RadarBlip[];
}

/** A fully-zeroed state — useful for tests and as a reset baseline. */
export function emptyHudState(): HudState {
  return {
    throttle: 0,
    shield: 1,
    velocityKms: 0,
    weaponName: '',
    briefing: '',
    blips: [],
  };
}

/** Clamps a value into [0, 1], coercing NaN to 0. */
export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}
