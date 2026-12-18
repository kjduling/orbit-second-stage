import type { Scene } from '@babylonjs/core/scene';
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import {
  AdvancedDynamicTexture,
  type Container,
  Control,
  Ellipse,
  Rectangle,
  TextBlock,
} from '@babylonjs/gui';
// Root import on purpose: the GUI package's deep modules register control
// builders as side effects (same trap class as the planeBuilder note that
// used to live here). The root bundle guarantees every control resolves.
import { clamp01, type HudState } from './HudState';

/**
 * First-pass in-game HUD, matching the original Orbit game's layout:
 * center reticle, circular radar bottom-center, velocity bar + readout left
 * of it, shield thermometer right, weapon name beside that, and orange
 * briefing text center-screen. Rendered with a Babylon GUI fullscreen
 * AdvancedDynamicTexture — screen-space controls handle resolution, aspect
 * ratio, and layering natively (no camera-parented plane, no depth hacks).
 *
 * Phase 7 tickets replace the state feed with real ECS reads; this file is
 * deliberately the "get it on screen" version.
 */

/** Tunable layout constants, exported for tests. Sizes are in pixels unless noted. */
export const HUD_CONSTANTS = {
  /** Radar diameter as a fraction of viewport height (clamped by width too). */
  radarHeightFraction: 0.3,
  /** Radar bottom margin as a fraction of viewport height. */
  radarBottomMargin: 0.03,
  /** Inner range ring radius as a fraction of the radar radius. */
  innerRingFraction: 0.52,
  /** Vertical bar width / gap from radar, as fractions of radar diameter. */
  barWidthFraction: 0.08,
  barGapFraction: 0.14,
  /** Cells per vertical bar (scan-line look: filled cell + gap). */
  barCells: 32,
  /** Blip pool size — enough for planets + moons + targets. */
  blipPoolSize: 96,
  /** Speed that fills the velocity bar, km/s. */
  maxVelocityKms: 300,
  /** Palette (matches the original game's look). */
  colors: {
    radarBorder: '#8a8a2a',
    radarFill: 'rgba(10, 10, 40, 0.55)',
    blipPlanet: '#4b70dd',
    barFrame: 'rgba(32, 96, 32, 0.6)',
    barEmpty: 'rgba(32, 96, 32, 0.15)',
    velocityForward: '#30c030',
    velocityBackward: '#e04040',
    shieldHigh: '#30c030',
    shieldMid: '#c0c030',
    shieldLow: '#e04040',
    weaponReady: '#c060ff',
    briefing: '#e08020',
    reticle: '#c8c8c8',
  },
} as const;

/** Public HUD contract (mirrors ISun/IStarfield's shape). */
export interface IHud {
  /** Build the fullscreen GUI overlay into the scene. */
  create(scene: Scene): void;
  /** Refresh the HUD for one frame from the given state snapshot. */
  update(state: HudState): void;
  /** Disposes the overlay texture and every control. Idempotent. */
  dispose(): void;
}

/** The HUD mesh name, exported for tests. */
export const HUD_MESH_NAME = 'hud';

/**
 * Maps a world-frame XZ offset (relative to the player) into radar-local
 * coordinates rotated by the player's heading, so "forward" is always up on
 * the radar like the original game. Pure function — unit-tested directly.
 */
export function projectBlipToRadar(
  dx: number,
  dz: number,
  headingRad: number,
  rangeUnits: number,
  radarRadiusPx: number,
): { x: number; y: number } | null {
  // Rotate world offset into player-local frame (heading 0 = +Z forward).
  const cos = Math.cos(headingRad);
  const sin = Math.sin(headingRad);
  const localX = dx * cos - dz * sin;
  const localZ = dx * sin + dz * cos;
  // Radar "up" is local forward (+Z here so the blip moves up when the
  // target is ahead).
  const scale = radarRadiusPx / rangeUnits;
  return { x: localX * scale, y: -localZ * scale };
}

interface BarCells {
  container: Rectangle;
  cells: Rectangle[];
  /** Last fill fraction drawn — skip repaints when unchanged. */
  lastFill: number;
  lastColor: string;
}

export class Hud implements IHud {
  private adt: AdvancedDynamicTexture | null = null;
  /** Cached engine handle for viewport-size queries in layout(). */
  private engine: AbstractEngine | null = null;
  /** Player heading (radians) used to rotate radar blips; 0 = +Z forward. */
  private headingRad = 0;

  // Layout-dependent controls (created once, repositioned on resize).
  private radarBox: Rectangle | null = null;
  private innerRing: Ellipse | null = null;
  /** Quadrant divider spokes — thin rotated rectangles (deterministic
   *  geometry; the Line control's coordinate frame fought us). */
  private dividers: Rectangle[] = [];
  private blips: Ellipse[] = [];
  private velocityBar: BarCells | null = null;
  private shieldBar: BarCells | null = null;
  private velocityText: TextBlock | null = null;
  private weaponText: TextBlock | null = null;
  private briefingText: TextBlock | null = null;
  private reticleTicks: Rectangle[] = [];

  /** Viewport size the current layout was computed for. */
  private layoutW = 0;
  private layoutH = 0;
  /** Current radar radius in px (set by layout()). */
  private radarRadiusPx = 1;

  /** The HUD has no scene mesh anymore — GUI renders in its own layer. */
  public get mesh(): Mesh | null {
    return null;
  }

  /** Sets the player heading so radar "forward" tracks ship orientation. */
  public setHeading(headingRad: number): void {
    this.headingRad = headingRad;
  }

  public create(scene: Scene): void {
    this.adt = AdvancedDynamicTexture.CreateFullscreenUI(HUD_MESH_NAME, true, scene);
    this.engine = scene.getEngine();
    const root = this.adt.rootContainer;

    // Nothing in the HUD should eat pointer events — the ArcRotateCamera
    // needs drags everywhere, including over the radar.
    root.isPointerBlocker = false;

    this.buildRadar(root);
    this.buildReticle(root);
    this.buildText(root);

    // layoutW/H stay at 0 so the first layout() call always runs — controls
    // default to 100% size and would cover the screen until laid out.
    this.layout();
  }

  // ---------------------------------------------------------------- build --

  private buildRadar(root: Container): void {
    const c = HUD_CONSTANTS.colors;

    // Circular radar disc. Blips are children; anything past the rim is
    // hidden in updateBlips() (GUI 9.40 has no public Rectangle.clip).
    const radar = new Rectangle('hud-radar');
    radar.background = c.radarFill;
    radar.color = c.radarBorder;
    radar.thickness = 2;
    radar.isHitTestVisible = false;
    root.addControl(radar);
    this.radarBox = radar;

    const ring = new Ellipse('hud-radar-inner-ring');
    ring.background = 'rgba(0, 0, 0, 0)';
    ring.color = c.radarBorder;
    ring.thickness = 1;
    ring.isHitTestVisible = false;
    radar.addControl(ring);
    this.innerRing = ring;

    // Four diagonal spokes between the inner ring and the rim, like the
    // original game's quadrant dividers. Thin rectangles rotated into place
    // by layout() — sized/positioned there each relayout.
    for (let i = 0; i < 4; i++) {
      const spoke = new Rectangle(`hud-radar-spoke-${i}`);
      spoke.background = c.radarBorder;
      spoke.color = 'rgba(0, 0, 0, 0)';
      spoke.thickness = 0;
      spoke.alpha = 0.9;
      spoke.isHitTestVisible = false;
      radar.addControl(spoke);
      this.dividers.push(spoke);
    }

    // Blip pool — positioned/colored per frame, hidden when unused.
    for (let i = 0; i < HUD_CONSTANTS.blipPoolSize; i++) {
      const blip = new Ellipse(`hud-blip-${i}`);
      blip.background = c.blipPlanet;
      blip.color = 'rgba(0, 0, 0, 0)';
      blip.thickness = 0;
      blip.isHitTestVisible = false;
      blip.isVisible = false;
      radar.addControl(blip);
      this.blips.push(blip);
    }
  }

  private buildReticle(root: Container): void {
    // Small centered cross with a gap — four ticks around screen center.
    for (let i = 0; i < 4; i++) {
      const tick = new Rectangle(`hud-reticle-${i}`);
      tick.background = HUD_CONSTANTS.colors.reticle;
      tick.color = 'rgba(0, 0, 0, 0)';
      tick.thickness = 0;
      tick.isHitTestVisible = false;
      root.addControl(tick);
      this.reticleTicks.push(tick);
    }
  }

  private buildText(root: Container): void {
    const velocity = new TextBlock('hud-velocity', '0');
    velocity.fontFamily = 'monospace';
    velocity.isHitTestVisible = false;
    root.addControl(velocity);
    this.velocityText = velocity;

    const weapon = new TextBlock('hud-weapon', '');
    weapon.fontFamily = 'monospace';
    weapon.isHitTestVisible = false;
    root.addControl(weapon);
    this.weaponText = weapon;

    const briefing = new TextBlock('hud-briefing', '');
    briefing.fontFamily = 'monospace';
    briefing.color = HUD_CONSTANTS.colors.briefing;
    briefing.textWrapping = true;
    briefing.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
    briefing.isHitTestVisible = false;
    root.addControl(briefing);
    this.briefingText = briefing;

    this.velocityBar = this.buildBar(root, 'hud-velocity-bar');
    this.shieldBar = this.buildBar(root, 'hud-shield-bar');
  }

  private buildBar(root: Container, name: string): BarCells {
    const container = new Rectangle(name);
    container.background = HUD_CONSTANTS.colors.barEmpty;
    container.color = HUD_CONSTANTS.colors.barFrame;
    container.thickness = 1;
    container.isHitTestVisible = false;
    root.addControl(container);

    const cells: Rectangle[] = [];
    for (let i = 0; i < HUD_CONSTANTS.barCells; i++) {
      const cell = new Rectangle(`${name}-cell-${i}`);
      cell.color = 'rgba(0, 0, 0, 0)';
      cell.thickness = 0;
      cell.isHitTestVisible = false;
      container.addControl(cell);
      cells.push(cell);
    }
    return { container, cells, lastFill: -1, lastColor: '' };
  }

  // --------------------------------------------------------------- layout --

  /** Recomputes every control's size/position from the current viewport. */
  private layout(): void {
    if (!this.adt || !this.engine || !this.radarBox) return;
    const w = this.engine.getRenderWidth();
    const h = this.engine.getRenderHeight();
    if (w === this.layoutW && h === this.layoutH) return;
    this.layoutW = w;
    this.layoutH = h;

    const k = HUD_CONSTANTS;
    // Radar: fraction of height, but never wider than the viewport allows.
    const diameter = Math.min(h * k.radarHeightFraction, w * 0.4);
    const radius = diameter / 2;
    this.radarRadiusPx = radius;

    // Screen-center-relative offsets (all top-level controls are centered).
    const bottomMargin = h * k.radarBottomMargin;
    const radarCenterY = h / 2 - radius - bottomMargin;

    this.radarBox.width = `${diameter}px`;
    this.radarBox.height = `${diameter}px`;
    // Square + half-side corner radius = circle.
    this.radarBox.cornerRadius = radius;
    this.radarBox.left = '0px';
    this.radarBox.top = `${radarCenterY}px`;

    const innerR = radius * k.innerRingFraction;
    if (this.innerRing) {
      this.innerRing.width = `${innerR * 2}px`;
      this.innerRing.height = `${innerR * 2}px`;
    }
    // Diagonal spokes from inner ring to rim at 45°/135°/225°/315°.
    // Screen coordinates are y-down, so angles run clockwise from +X; the
    // rectangle's long axis is X, so rotationZ = angle aligns it radially.
    const spokeLen = radius - innerR;
    const midR = (radius + innerR) / 2;
    this.dividers.forEach((spoke, i) => {
      const angle = Math.PI / 4 + (i * Math.PI) / 2;
      spoke.width = `${spokeLen}px`;
      spoke.height = '1.5px';
      spoke.left = `${Math.cos(angle) * midR}px`;
      spoke.top = `${Math.sin(angle) * midR}px`;
      spoke.rotation = angle;
    });

    const blipSize = Math.max(3, diameter * 0.02);
    for (const blip of this.blips) {
      blip.width = `${blipSize}px`;
      blip.height = `${blipSize}px`;
    }

    // Bars flank the radar: same height as its diameter.
    const barW = Math.max(8, diameter * k.barWidthFraction);
    const gap = diameter * k.barGapFraction;
    const barH = diameter;
    this.layoutBar(this.velocityBar, -radius - gap - barW / 2, radarCenterY, barW, barH);
    this.layoutBar(this.shieldBar, radius + gap + barW / 2, radarCenterY, barW, barH);

    // Velocity readout sits left of the velocity bar, vertically centered.
    if (this.velocityText) {
      this.velocityText.width = '90px';
      this.velocityText.height = '30px';
      this.velocityText.fontSize = Math.max(14, diameter * 0.09);
      this.velocityText.left = `${-radius - gap - barW - 50}px`;
      this.velocityText.top = `${radarCenterY}px`;
      this.velocityText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
    }

    // Weapon label sits right of the shield bar, near its top.
    if (this.weaponText) {
      this.weaponText.width = '160px';
      this.weaponText.height = '30px';
      this.weaponText.fontSize = Math.max(13, diameter * 0.075);
      this.weaponText.left = `${radius + gap + barW + 85}px`;
      this.weaponText.top = `${radarCenterY - barH * 0.32}px`;
      this.weaponText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    }

    // Briefing text: centered, a little above the middle.
    if (this.briefingText) {
      this.briefingText.width = `${w * 0.6}px`;
      this.briefingText.height = `${h * 0.3}px`;
      this.briefingText.fontSize = Math.max(16, h * 0.028);
      this.briefingText.left = '0px';
      this.briefingText.top = `${-h * 0.08}px`;
    }

    // Reticle ticks: short arms with a gap around dead center.
    const tickLen = Math.max(6, h * 0.011);
    const tickThick = 2;
    const tickGap = Math.max(3, h * 0.005);
    const [up, down, left, right] = this.reticleTicks;
    if (up) {
      up.width = `${tickThick}px`;
      up.height = `${tickLen}px`;
      up.left = '0px';
      up.top = `${-(tickGap + tickLen / 2)}px`;
    }
    if (down) {
      down.width = `${tickThick}px`;
      down.height = `${tickLen}px`;
      down.left = '0px';
      down.top = `${tickGap + tickLen / 2}px`;
    }
    if (left) {
      left.width = `${tickLen}px`;
      left.height = `${tickThick}px`;
      left.left = `${-(tickGap + tickLen / 2)}px`;
      left.top = '0px';
    }
    if (right) {
      right.width = `${tickLen}px`;
      right.height = `${tickThick}px`;
      right.left = `${tickGap + tickLen / 2}px`;
      right.top = '0px';
    }
  }

  private layoutBar(
    bar: BarCells | null,
    centerX: number,
    centerY: number,
    width: number,
    height: number,
  ): void {
    if (!bar) return;
    bar.container.width = `${width}px`;
    bar.container.height = `${height}px`;
    bar.container.left = `${centerX}px`;
    bar.container.top = `${centerY}px`;

    const period = height / HUD_CONSTANTS.barCells;
    const cellH = Math.max(2, period * 0.7);
    bar.cells.forEach((cell, i) => {
      cell.width = `${Math.max(4, width - 4)}px`;
      cell.height = `${cellH}px`;
      // Cell 0 is the bottom of the bar; GUI top grows downward.
      cell.left = '0px';
      cell.top = `${height / 2 - period * i - cellH / 2}px`;
    });
    bar.lastFill = -1; // force a repaint after relayout
  }

  // --------------------------------------------------------------- update --

  public update(state: HudState): void {
    if (!this.adt) return;
    this.layout();
    this.updateBlips(state);
    this.updateVelocity(state);
    this.updateShield(state);
    this.updateWeapon(state);
    this.updateBriefing(state);
  }

  private updateBlips(state: HudState): void {
    const radius = this.radarRadiusPx;
    // Radar range in game units mapped to the radar radius. Phase 7.1 makes
    // this configurable per mission.
    const rangeUnits = 2_500;
    state.blips.forEach((blip, i) => {
      const control = this.blips[i];
      if (!control) return;
      const projected = projectBlipToRadar(blip.x, blip.z, this.headingRad, rangeUnits, radius);
      // Hide blips outside the radar circle (the clip is a backstop).
      if (!projected || Math.hypot(projected.x, projected.y) > radius) {
        control.isVisible = false;
        return;
      }
      control.isVisible = true;
      control.background = blip.color;
      control.left = `${projected.x}px`;
      control.top = `${projected.y}px`;
    });
    // Hide unused pool entries.
    for (let i = state.blips.length; i < this.blips.length; i++) {
      this.blips[i].isVisible = false;
    }
  }

  private updateVelocity(state: HudState): void {
    const v = state.velocityKms;
    const color =
      v < 0 ? HUD_CONSTANTS.colors.velocityBackward : HUD_CONSTANTS.colors.velocityForward;
    if (this.velocityText) {
      this.velocityText.text = `${Math.round(v)}`;
      this.velocityText.color = color;
    }
    this.fillBar(this.velocityBar, Math.min(1, Math.abs(v) / HUD_CONSTANTS.maxVelocityKms), color);
  }

  private updateShield(state: HudState): void {
    const shield = clamp01(state.shield);
    // Color thresholds from design/Orbit.md §4: green > 66%, yellow > 33%, red below.
    const color =
      shield > 0.66
        ? HUD_CONSTANTS.colors.shieldHigh
        : shield > 0.33
          ? HUD_CONSTANTS.colors.shieldMid
          : HUD_CONSTANTS.colors.shieldLow;
    this.fillBar(this.shieldBar, shield, color);
  }

  private fillBar(bar: BarCells | null, fraction: number, color: string): void {
    if (!bar) return;
    if (fraction === bar.lastFill && color === bar.lastColor) return;
    const filled = Math.round(fraction * bar.cells.length);
    const colorChanged = color !== bar.lastColor;
    bar.cells.forEach((cell, i) => {
      if (colorChanged || i < filled !== cell.isVisible) {
        cell.isVisible = i < filled;
        if (colorChanged) cell.background = color;
      }
    });
    bar.lastFill = fraction;
    bar.lastColor = color;
  }

  private updateWeapon(state: HudState): void {
    if (!this.weaponText) return;
    this.weaponText.text = state.weaponName;
    this.weaponText.color = HUD_CONSTANTS.colors.weaponReady;
    this.weaponText.isVisible = state.weaponName.length > 0;
  }

  private updateBriefing(state: HudState): void {
    if (!this.briefingText) return;
    this.briefingText.text = state.briefing;
    this.briefingText.isVisible = state.briefing.length > 0;
  }

  public dispose(): void {
    this.adt?.dispose();
    this.adt = null;
    this.engine = null;
    this.radarBox = null;
    this.innerRing = null;
    this.dividers = [];
    this.blips = [];
    this.velocityBar = null;
    this.shieldBar = null;
    this.velocityText = null;
    this.weaponText = null;
    this.briefingText = null;
    this.reticleTicks = [];
  }
}

/** Factory mirroring createSun/createStarfield. */
export function createHud(scene: Scene): Hud {
  const hud = new Hud();
  hud.create(scene);
  return hud;
}
