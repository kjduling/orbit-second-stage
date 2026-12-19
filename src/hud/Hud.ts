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
  /** Minimum px between the HUD cluster and the viewport edge (radar shrinks to honor it). */
  edgeMarginPx: 8,
  /** Gap between a bar's outer edge and the anchored edge of its text box. */
  textGapPx: 5,
  /** Monospace advance (em) used when canvas measurement is unavailable (jsdom/tests). */
  fallbackCharAdvanceEm: 0.65,
  /**
   * Character budgets reserved for each readout when sizing the radar, so the
   * radar doesn't resize as the velocity digits or weapon name change.
   */
  velocityReserveChars: 5,
  weaponReserveChars: 12,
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

/**
 * Velocity readout font size for a given radar diameter — shared by layout()
 * and the cluster-fit math so both agree on the glyph budget.
 */
function velocityFontSize(diameter: number): number {
  return Math.max(14, diameter * 0.09);
}

/** Weapon label font size for a given radar diameter (see {@link velocityFontSize}). */
function weaponFontSize(diameter: number): number {
  return Math.max(13, diameter * 0.075);
}

/** Shield bar color thresholds from design/Orbit.md §4: green > 66%, yellow > 33%, red below. */
function shieldColor(shield: number): string {
  if (shield > 0.66) return HUD_CONSTANTS.colors.shieldHigh;
  if (shield > 0.33) return HUD_CONSTANTS.colors.shieldMid;
  return HUD_CONSTANTS.colors.shieldLow;
}

/** Lazily-created 2D context used for text measurement (null until first successful attempt). */
let measureContext: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;
/** True once context creation has failed — stops retrying on every call. */
let measureUnavailable = false;

/**
 * Measures monospace text with the same font metrics Babylon's GUI uses.
 *
 * OffscreenCanvas is feature-detected so jsdom (vitest) never touches a real
 * canvas; where measurement is unavailable we fall back to a slightly-wide
 * constant monospace advance. Pure function — unit-tested directly.
 *
 * @param text — String to measure.
 * @param fontSizePx — Font size in CSS pixels.
 * @returns Measured width in pixels (fallback estimate when no canvas is available).
 */
export function measureMonospaceText(text: string, fontSizePx: number): number {
  if (!measureContext && !measureUnavailable) {
    try {
      measureContext =
        typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(1, 1).getContext('2d') : null;
    } catch {
      measureContext = null;
    }
    if (!measureContext) measureUnavailable = true;
  }
  if (measureContext) {
    measureContext.font = `${fontSizePx}px monospace`;
    return measureContext.measureText(text).width;
  }
  return text.length * HUD_CONSTANTS.fallbackCharAdvanceEm * fontSizePx;
}

/**
 * Half-width of the full HUD cluster — screen center to the outer edge of
 * whichever side (velocity readout or weapon label) reaches farther — for a
 * given radar diameter. Uses fixed character budgets so the radar size stays
 * stable while text content changes. Pure function — unit-tested directly.
 */
export function hudClusterHalfWidth(diameter: number): number {
  const k = HUD_CONSTANTS;
  const side =
    diameter / 2 +
    diameter * k.barGapFraction +
    Math.max(8, diameter * k.barWidthFraction) +
    k.textGapPx;
  const velocityText = measureMonospaceText(
    '-'.repeat(k.velocityReserveChars),
    velocityFontSize(diameter),
  );
  const weaponText = measureMonospaceText(
    'm'.repeat(k.weaponReserveChars),
    weaponFontSize(diameter),
  );
  return Math.max(side + velocityText, side + weaponText);
}

/** One vertical scan-line bar (velocity or shield): a framed container plus its cell stack. */
interface BarCells {
  /** Framed outer rectangle, sized/positioned by layoutBar(). */
  container: Rectangle;
  /** Cell rectangles, bottom (index 0) to top — visibility encodes the fill level. */
  cells: Rectangle[];
  /** Last fill fraction drawn — skip repaints when unchanged. */
  lastFill: number;
  /** Last color drawn — a change forces every cell to repaint. */
  lastColor: string;
}

/**
 * Babylon GUI implementation of {@link IHud} — see the file header for the
 * layout overview. Controls are built once in create() and only repositioned
 * when the viewport changes; per-frame updates repaint just what changed
 * (fill fractions, text content), so idle frames cost almost nothing.
 */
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

  // Text-fit state: anchor edges (the side facing the radar) and font sizes
  // computed by layout(), plus a per-block key of the last applied fit so
  // unchanged text doesn't re-mark controls dirty every frame.
  private velocityAnchorX = 0;
  private weaponAnchorX = 0;
  private velocityFontPx = 14;
  private weaponFontPx = 13;
  private readonly fitKeys = new Map<TextBlock, string>();

  /** The HUD has no scene mesh anymore — GUI renders in its own layer. */
  public get mesh(): Mesh | null {
    return null;
  }

  /** Sets the player heading so radar "forward" tracks ship orientation. */
  public setHeading(headingRad: number): void {
    this.headingRad = headingRad;
  }

  /**
   * Builds the fullscreen GUI texture and every control, then runs the first
   * layout pass. Call once per scene; update() drives everything after that.
   */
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

  /**
   * Builds the radar disc, inner range ring, quadrant spokes, and the pooled
   * blip ellipses as children of root. Blips start hidden; updateBlips()
   * positions/colors them per frame.
   */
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

  /** Builds the four centered reticle ticks; layoutReticleTicks() positions them. */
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

  /** Builds the velocity/weapon/briefing text blocks and the two scan-line bars. */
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

  /**
   * Builds one vertical bar: a framed container plus its cell stack. The
   * returned handle starts with repaint state reset so the first fillBar()
   * always paints.
   */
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
    // Radar: fraction of height, but never wider than the viewport allows —
    // and shrunk further until the whole cluster (radar + bars + reserved
    // text) fits the width, so readouts never run off-screen. The fixed-point
    // iteration converges fast because the needed half-width is near-linear
    // in the diameter; 6 passes cover the font-size floors' kink.
    let diameter = Math.min(h * k.radarHeightFraction, w * 0.4);
    const availHalf = w / 2 - k.edgeMarginPx;
    for (let i = 0; i < 6 && availHalf > 0; i++) {
      const needHalf = hudClusterHalfWidth(diameter);
      if (needHalf <= availHalf) break;
      diameter *= availHalf / needHalf;
    }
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
    // The box is sized to the measured glyphs by fitTextBlock() with its
    // RIGHT edge anchored here — the old fixed-width box clipped glyphs once
    // fontSize scaled up with the radar ("257" lost its leading digit).
    if (this.velocityText) {
      this.velocityFontPx = velocityFontSize(diameter);
      this.velocityAnchorX = -radius - gap - barW - k.textGapPx;
      this.velocityText.fontSize = this.velocityFontPx;
      this.velocityText.top = `${radarCenterY}px`;
      this.velocityText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
      this.fitTextBlock(
        this.velocityText,
        this.velocityText.text,
        this.velocityFontPx,
        this.velocityAnchorX,
        true,
      );
    }

    // Weapon label sits right of the shield bar, near its top. LEFT edge
    // anchored — same measured-fit treatment as the velocity readout.
    if (this.weaponText) {
      this.weaponFontPx = weaponFontSize(diameter);
      this.weaponAnchorX = radius + gap + barW + k.textGapPx;
      this.weaponText.fontSize = this.weaponFontPx;
      this.weaponText.top = `${radarCenterY - barH * 0.32}px`;
      this.weaponText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
      this.fitTextBlock(
        this.weaponText,
        this.weaponText.text,
        this.weaponFontPx,
        this.weaponAnchorX,
        false,
      );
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
    this.layoutReticleTicks(h);
  }

  /** Positions the four reticle tick arms around screen center for height h. */
  private layoutReticleTicks(h: number): void {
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

  /**
   * Sizes a text block to its measured glyphs and positions it so the edge
   * facing the radar stays pinned at anchorX (the box grows away from it).
   * Replaces the old fixed-width boxes, which clipped glyphs whenever
   * fontSize scaled up with the radar diameter. A last-resort clamp keeps
   * the box on-screen at extreme aspect ratios.
   */
  private fitTextBlock(
    block: TextBlock,
    text: string,
    fontSizePx: number,
    anchorX: number,
    anchorRight: boolean,
  ): void {
    const key = `${text}|${fontSizePx}|${anchorX}`;
    if (this.fitKeys.get(block) === key) return;
    this.fitKeys.set(block, key);

    const width = Math.ceil(measureMonospaceText(text, fontSizePx)) + 2;
    const height = Math.ceil(fontSizePx * 1.4);
    block.width = `${width}px`;
    block.height = `${height}px`;
    // Keep the anchored edge fixed; grow the box away from the radar.
    let center = anchorX + (anchorRight ? -width / 2 : width / 2);
    const limit = Math.max(0, this.layoutW / 2 - width / 2 - HUD_CONSTANTS.edgeMarginPx);
    center = Math.min(Math.max(center, -limit), limit);
    block.left = `${center}px`;
  }

  /**
   * Sizes/positions one bar and its cells for the current layout (cell 0 at
   * the bottom), then forces a repaint by resetting the cached fill.
   */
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

  /**
   * Refreshes the HUD for one frame: relayouts if the viewport changed, then
   * repaints blips, velocity, shield, weapon, and briefing from the snapshot.
   */
  public update(state: HudState): void {
    if (!this.adt) return;
    this.layout();
    this.updateBlips(state);
    this.updateVelocity(state);
    this.updateShield(state);
    this.updateWeapon(state);
    this.updateBriefing(state);
  }

  /**
   * Projects each blip into radar-local space, hides anything past the rim,
   * and hides unused pool entries. Blips beyond the pool size are dropped.
   */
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

  /** Repaints the velocity readout (green forward / red backward) and fills the bar to |v| / maxVelocityKms. */
  private updateVelocity(state: HudState): void {
    const v = state.velocityKms;
    const color =
      v < 0 ? HUD_CONSTANTS.colors.velocityBackward : HUD_CONSTANTS.colors.velocityForward;
    if (this.velocityText) {
      const text = `${Math.round(v)}`;
      this.velocityText.text = text;
      this.velocityText.color = color;
      // Re-fit when the digit count changes (e.g. "257" → "-120") so the
      // box never clips and the right edge stays anchored at the bar.
      this.fitTextBlock(this.velocityText, text, this.velocityFontPx, this.velocityAnchorX, true);
    }
    this.fillBar(this.velocityBar, Math.min(1, Math.abs(v) / HUD_CONSTANTS.maxVelocityKms), color);
  }

  /** Fills the shield bar with the clamped shield fraction and its threshold color. */
  private updateShield(state: HudState): void {
    const shield = clamp01(state.shield);
    this.fillBar(this.shieldBar, shield, shieldColor(shield));
  }

  /**
   * Repaints a scan-line bar only when the fill fraction or color changed:
   * cells below the filled count become visible, the rest hide.
   */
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

  /** Shows/hides the weapon label and re-fits its box to the current name. */
  private updateWeapon(state: HudState): void {
    if (!this.weaponText) return;
    this.weaponText.text = state.weaponName;
    this.weaponText.color = HUD_CONSTANTS.colors.weaponReady;
    this.weaponText.isVisible = state.weaponName.length > 0;
    // Keep the box measured to the full name — the old fixed width clipped
    // longer names ("PhotonRay" rendered as "Photor").
    this.fitTextBlock(
      this.weaponText,
      state.weaponName,
      this.weaponFontPx,
      this.weaponAnchorX,
      false,
    );
  }

  /** Shows/hides the center-screen orange briefing text. */
  private updateBriefing(state: HudState): void {
    if (!this.briefingText) return;
    this.briefingText.text = state.briefing;
    this.briefingText.isVisible = state.briefing.length > 0;
  }

  /** Disposes the GUI texture and drops every control reference. Idempotent. */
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
    this.fitKeys.clear();
  }
}

/** Factory mirroring createSun/createStarfield. */
export function createHud(scene: Scene): Hud {
  const hud = new Hud();
  hud.create(scene);
  return hud;
}
