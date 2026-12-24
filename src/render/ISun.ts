/**
 * Public sun contract (implementation_plan.md, Render layer → SceneFactory
 * "sun light at Sol"): the textured, self-glowing sphere at the origin plus
 * the scene's primary PointLight. Extended from the ../orbit-second-stage
 * design (src/planets/Sun.ts) with a synchronous `dispose()` matching
 * IStarfield, and `mesh`/`light` accessors for tests/debugging.
 *
 * The single implementation is {@link Sun} (src/render/Sun.ts); callers
 * depend on this interface so tests can inject fixtures and future phases
 * (mission event "hide the sun", light-rig swaps) never touch call sites.
 *
 * Deliberately engine-free: no GameObject/component base classes — the
 * dropped @orbit-second-stage/engine package is not a dependency of this
 * rewrite (Kevin, 2026-12-23).
 *
 * @see src/render/Sun.ts — implementation
 */
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { PointLight } from '@babylonjs/core/Lights/pointLight';

export interface ISun {
  /** The sun sphere mesh (null after dispose()). */
  readonly mesh: Mesh | null;
  /** The sun's PointLight at Sol (null after dispose()). */
  readonly light: PointLight | null;
  /** Advance the sun's spin by spinRate × dt (radians, wrapped at 2π). Call per frame. */
  update(dtSeconds: number): void;
  /**
   * Disposes the glow layer, light, and sphere (with its material + texture).
   * Idempotent — safe to call twice.
   */
  dispose(): void;
}
