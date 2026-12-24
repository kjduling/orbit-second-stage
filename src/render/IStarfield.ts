/**
 * Public starfield contract (implementation_plan.md, Render layer →
 * Starfield): build the star mesh into a Babylon scene, switch density, and
 * keep the sky shell glued to the camera every frame. Extended from the
 * original design with `dispose()` for lifecycle ownership and `starCount`
 * for tests/debugging.
 *
 * The single implementation is {@link Starfield} (src/render/Starfield.ts);
 * callers depend on this interface so tests can inject fixtures and future
 * phases can swap renderers without touching call sites.
 *
 * @see src/render/Starfield.ts — implementation
 */
import type { StarDensity } from './StarDensity.js';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import type { Scene } from '@babylonjs/core/scene';

export interface IStarfield {
  /** Build the star mesh + material into the scene and apply the initial density. */
  create(scene: Scene): void;
  /** Switch between sparse (brightest ~6.8K) and dense (all ~71K) stars. */
  setDensity(density: StarDensity): void;
  /** Re-center the shell on the camera and refresh frustum culling. Call per frame. */
  updateCamera(camera: Camera): void;
  /** Number of candidate stars for the current density (before culling). */
  readonly starCount: number;
  /** Disposes the star mesh and material. Idempotent — safe to call twice. */
  dispose(): void;
}
