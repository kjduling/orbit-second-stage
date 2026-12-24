/**
 * Integration tests for the Starfield class (implementation_plan.md, Render
 * layer → Starfield) — the full matrix ported from ../orbit-second-stage:
 * happy paths (dense/sparse counts, brightest-white/dimmest-reddish colors,
 * behind-camera culling, density switching, depth order) and sad paths (empty
 * catalog, camera at origin, dispose, update-before-create).
 *
 * Stars are camera-facing quads (4 vertices each — WebGPU has no point-size
 * control, so GL points can't be used), which the index-buffer assertions
 * below account for: every kept star contributes a two-triangle fan
 * [v0,v1,v2, v0,v2,v3] over its four corner vertices.
 *
 * NullEngine + real Scene/Camera, no mocks. Pure functions live in
 * StarMath.test.ts; these tests read actual vertex/index buffers off the mesh.
 */
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import catalogRaw from '../../data/starfield/stars.csv?raw';
import type { StarRecord } from '../../src/render/StarRecord.js';
import { Starfield, createStarfield } from '../../src/render/Starfield.js';
import {
  parseStarCatalog,
  starQuadHalfSize,
  STARFIELD_CONSTANTS,
  STARFIELD_MESH_NAME,
} from '../../src/render/StarMath.js';

describe('Starfield', () => {
  let engine: NullEngine;

  beforeAll(() => {
    engine = new NullEngine();
  });

  function buildScene(): Scene {
    return new Scene(engine);
  }

  /**
   * ArcRotateCamera at (0, 0, radius) looking at the origin — forward is -Z.
   * getViewMatrix(true) forces the position/rotation recompute so getForwardRay
   * is valid without a render loop.
   */
  function buildCamera(scene: Scene, radius = 180): ArcRotateCamera {
    const camera = new ArcRotateCamera(
      'testCamera',
      Math.PI / 2, // alpha
      Math.PI / 2, // beta
      radius,
      Vector3.Zero(),
      scene,
    );
    camera.getViewMatrix(true);
    return camera;
  }

  /** Inverse of raDecToUnitVector: equatorial coords for a (unit) direction. */
  function raDecForDirection(direction: Vector3): { raDeg: number; decDeg: number } {
    const unit = direction.normalize();
    const decDeg = (Math.asin(Math.min(Math.max(unit.y, -1), 1)) * 180) / Math.PI;
    let raDeg = (Math.atan2(unit.z, unit.x) * 180) / Math.PI;
    if (raDeg < 0) raDeg += 360;
    return { raDeg, decDeg };
  }

  /** Deterministic fixture stars spread over the whole sky (LCG, no Math.random). */
  function skyFixtureStars(count: number): StarRecord[] {
    let state = 0x57ea2;
    const next = (): number => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 0x100000000;
    };
    return Array.from({ length: count }, () => ({
      raDeg: next() * 360,
      decDeg: (Math.asin(2 * next() - 1) * 180) / Math.PI,
      magnitude: 2 + next() * 6.5,
    }));
  }

  /** The two-triangle fan applyIndices() emits for star `star` (vertices 4·star…). */
  function quadFan(star: number): number[] {
    const v = star * 4;
    return [v, v + 1, v + 2, v, v + 2, v + 3];
  }

  /** Star index owning each quad of an index buffer (6 indices per quad). */
  function drawnStars(indices: ArrayLike<number>): Set<number> {
    const stars = new Set<number>();
    for (let o = 0; o < indices.length; o += 6) stars.add(Math.floor(indices[o] / 4));
    return stars;
  }

  describe('integration with the bundled catalog', () => {
    it('dense mode creates a quad-billboard mesh with 65K+ stars', () => {
      const scene = buildScene();
      const starfield = createStarfield(scene);

      expect(starfield.starCount).toBeGreaterThanOrEqual(65_000);
      const mesh = scene.getMeshByName(STARFIELD_MESH_NAME);
      expect(mesh).toBeDefined();
      const positions = mesh!.getVerticesData('position');
      expect(positions).not.toBeNull();
      // One camera-facing quad (4 vertices) per star.
      expect(positions!.length / 3).toBe(starfield.starCount * 4);

      const material = mesh!.material as StandardMaterial;
      // Quads, not GL points — WebGPU rasterizes point-list at a fixed 1px.
      expect(material.pointsCloud).toBe(false);
      expect(material.disableLighting).toBe(true);
      // Quads face the camera via radial orientation; both sides render so
      // winding order never matters.
      expect(material.backFaceCulling).toBe(false);

      starfield.dispose();
    });

    it('sizes star quads for a constant apparent size, independent of hardware scaling', () => {
      const scene = buildScene();
      const camera = buildCamera(scene);
      const starfield = new Starfield(skyFixtureStars(1));
      starfield.create(scene);
      starfield.updateCamera(camera);
      const mesh = scene.getMeshByName(STARFIELD_MESH_NAME)!;

      // NullEngine has no canvas, so the viewport height comes from
      // getRenderHeight() × hardware scaling level. Pin both to simulate a
      // DPR-1 display with a 1000px-tall CSS viewport.
      const heightSpy = vi.spyOn(engine, 'getRenderHeight').mockReturnValue(1000);
      const scalingSpy = vi.spyOn(engine, 'getHardwareScalingLevel').mockReturnValue(1);
      starfield.updateCamera(camera);

      const expectedHalf = starQuadHalfSize(
        camera.fov,
        STARFIELD_CONSTANTS.shellRadius,
        STARFIELD_CONSTANTS.apparentSizePx,
        1000,
      );
      // Star 0's quad edge (corner v0 → v1) is exactly 2× the half-size…
      // (relative tolerance: positions are Float32 and the shell radius is
      // 500, so corner quantization alone is ~1e-4 relative on a ~0.85 edge).
      const edgeLength = (positions: ArrayLike<number>): number =>
        Math.hypot(
          positions[3] - positions[0],
          positions[4] - positions[1],
          positions[5] - positions[2],
        );
      const expectEdge = (positions: ArrayLike<number>, expected: number): void => {
        expect(Math.abs(edgeLength(positions) - expected) / expected).toBeLessThan(1e-4);
      };
      expectEdge(mesh.getVerticesData('position')!, expectedHalf * 2);

      // Simulate a DPR-2 display: same CSS viewport, framebuffer doubles and
      // the hardware scaling level halves. Geometry must NOT change — that is
      // the whole point of quads replacing GL points (whose sizes were
      // framebuffer pixels and shrank to half apparent size at DPR 2).
      heightSpy.mockReturnValue(2000);
      scalingSpy.mockReturnValue(0.5);
      starfield.updateCamera(camera);
      expectEdge(mesh.getVerticesData('position')!, expectedHalf * 2);

      // A genuinely taller CSS viewport (2000px at level 1) halves the world
      // size — the apparent pixel size is what stays constant.
      heightSpy.mockReturnValue(2000);
      scalingSpy.mockReturnValue(1);
      starfield.updateCamera(camera);
      expectEdge(mesh.getVerticesData('position')!, expectedHalf);

      heightSpy.mockRestore();
      scalingSpy.mockRestore();
      starfield.dispose();
    });

    it('orients each quad perpendicular to its radial direction, centered on the shell', () => {
      const scene = buildScene();
      const camera = buildCamera(scene);
      const starfield = new Starfield(skyFixtureStars(8));
      starfield.create(scene);
      starfield.updateCamera(camera);
      const positions = scene.getMeshByName(STARFIELD_MESH_NAME)!.getVerticesData('position')!;

      for (const star of [0, 3, 7]) {
        const p = star * 12;
        // Centroid of the four corners sits on the shell sphere…
        const cx = (positions[p] + positions[p + 3] + positions[p + 6] + positions[p + 9]) / 4;
        const cy = (positions[p + 1] + positions[p + 4] + positions[p + 7] + positions[p + 10]) / 4;
        const cz = (positions[p + 2] + positions[p + 5] + positions[p + 8] + positions[p + 11]) / 4;
        expect(Math.hypot(cx, cy, cz)).toBeCloseTo(STARFIELD_CONSTANTS.shellRadius, 3);
        // …and the quad plane is perpendicular to the radial direction, so the
        // star faces the (shell-centered) camera head-on. Checked as a cosine
        // (relative) because Float32 corner quantization at radius 500 makes
        // the raw dot product noisy (~1e-2 absolute on ~400-magnitude terms).
        const ex = positions[p + 3] - positions[p];
        const ey = positions[p + 4] - positions[p + 1];
        const ez = positions[p + 5] - positions[p + 2];
        const dot = ex * cx + ey * cy + ez * cz;
        const cosine = Math.abs(dot) / (Math.hypot(ex, ey, ez) * STARFIELD_CONSTANTS.shellRadius);
        expect(cosine).toBeLessThan(1e-4);
      }

      starfield.dispose();
    });

    it('brightest vertex is RGB(1,1,1) and the dimmest vertex is reddish', () => {
      const scene = buildScene();
      const starfield = createStarfield(scene);
      const colors = scene.getMeshByName(STARFIELD_MESH_NAME)!.getVerticesData('color')!;
      const vertexCount = colors.length / 4;

      // Storage is dimmest-first: the first quad belongs to the dimmest star,
      // the last quad to the brightest (all four corners share one color).
      const dimmest = colors.slice(0, 3);
      const brightest = colors.slice((vertexCount - 1) * 4, (vertexCount - 1) * 4 + 3);

      expect(brightest[0]).toBeCloseTo(1, 5);
      expect(brightest[1]).toBeCloseTo(1, 5);
      expect(brightest[2]).toBeCloseTo(1, 5);
      expect(dimmest[0]).toBeGreaterThan(dimmest[1]);
      expect(dimmest[1]).toBeGreaterThan(dimmest[2]);

      starfield.dispose();
    });

    it('sparse mode keeps only stars at or below the sparse cutoff', () => {
      const scene = buildScene();
      const starfield = createStarfield(scene);
      const denseCount = starfield.starCount;

      const expectedSparse = parseStarCatalog(catalogRaw).filter(
        (star) => star.magnitude <= STARFIELD_CONSTANTS.sparseMagnitudeMax,
      ).length;

      starfield.setDensity('sparse');
      expect(starfield.starCount).toBe(expectedSparse);
      // Sparse is a small fraction of dense (~6.8K vs ~71K) — and it is the
      // brightest subset, never larger than dense.
      expect(starfield.starCount).toBeLessThan(denseCount / 2);
      expect(starfield.starCount).toBeGreaterThanOrEqual(6_000);

      // Before any updateCamera the index buffer covers exactly the sparse
      // range: one quad fan per kept star, contiguous and in storage order.
      const indices = Array.from(scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!);
      expect(indices).toHaveLength(expectedSparse * 6);
      for (let k = 0; k < expectedSparse; k += 1) {
        expect(indices.slice(k * 6, k * 6 + 6)).toEqual(quadFan(denseCount - expectedSparse + k));
      }

      starfield.dispose();
    });

    it('density round-trip restores the full dense count', () => {
      const scene = buildScene();
      const starfield = createStarfield(scene);
      const denseCount = starfield.starCount;

      starfield.setDensity('sparse');
      expect(starfield.starCount).toBeLessThan(denseCount);
      starfield.setDensity('dense');
      expect(starfield.starCount).toBe(denseCount);

      starfield.dispose();
    });

    it('index buffer draws stars in ascending order — brightest last', () => {
      const scene = buildScene();
      const starfield = createStarfield(scene);
      const indices = Array.from(scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!);

      expect(indices.length % 6).toBe(0);
      let previousStar = -1;
      for (let o = 0; o < indices.length; o += 6) {
        // Each group of six is one quad fan; its first index is the star's
        // first vertex, so star order is strictly ascending (dimmest-first
        // storage ⇒ brightest drawn last).
        const star = indices[o] / 4;
        expect(Number.isInteger(star)).toBe(true);
        expect(star).toBeGreaterThan(previousStar);
        previousStar = star;
        expect(indices.slice(o, o + 6)).toEqual(quadFan(star));
      }

      starfield.dispose();
    });
  });

  describe('culling and camera follow', () => {
    it('culled stars behind the camera are excluded from the index buffer', () => {
      const scene = buildScene();
      const camera = buildCamera(scene);
      const forward = camera.getForwardRay().direction.clone();

      // Fixture: one star straight ahead, one straight behind, one to the side.
      // Equal magnitudes keep the constructor's dimmest-first sort stable, so
      // star indices match fixture order (0=ahead, 1=behind, 2=side).
      const ahead = raDecForDirection(forward);
      const behind = raDecForDirection(forward.scale(-1));
      const side = raDecForDirection(Vector3.Cross(forward, Vector3.Up()).normalize());
      const starfield = new Starfield([
        { ...ahead, magnitude: 4 },
        { ...behind, magnitude: 4 },
        { ...side, magnitude: 4 },
      ]);
      starfield.create(scene);
      starfield.updateCamera(camera);

      const indices = Array.from(scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!);
      const drawn = drawnStars(indices);
      expect(drawn.has(0)).toBe(true); // ahead — visible
      expect(drawn.has(1)).toBe(false); // behind — culled
    });

    it('setDensity re-applies culling with the last known view (regression)', () => {
      const scene = buildScene();
      const camera = buildCamera(scene);
      const forward = camera.getForwardRay().direction.clone();
      const ahead = raDecForDirection(forward);
      const behind = raDecForDirection(forward.scale(-1));
      // Equal magnitudes keep the dimmest-first sort stable: 0=ahead, 1=behind.
      const starfield = new Starfield([
        { ...ahead, magnitude: 4 },
        { ...behind, magnitude: 4 },
      ]);
      starfield.create(scene);
      starfield.updateCamera(camera);

      // Switching density must re-cull with the stored view, not draw
      // everything — a stale cosLimit of -1 would silently disable culling
      // after the switch.
      starfield.setDensity('dense');
      const indices = Array.from(scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!);
      const drawn = drawnStars(indices);
      expect(drawn.has(0)).toBe(true); // ahead — visible
      expect(drawn.has(1)).toBe(false); // behind — still culled after the switch

      starfield.dispose();
    });

    it('culls roughly half the sky for a default FOV', () => {
      const scene = buildScene();
      const camera = buildCamera(scene);
      const starfield = new Starfield(skyFixtureStars(2000));
      starfield.create(scene);
      starfield.updateCamera(camera);

      const indices = scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!;
      expect(indices.length).toBeGreaterThan(0);
      // A ~46° vertical FOV + margin keeps well under 60% of the sphere.
      expect(indices.length / 6).toBeLessThan(2000 * 0.6);
    });

    it('follows the camera (skybox shell re-centers) and throttles tiny moves', () => {
      const scene = buildScene();
      const camera = buildCamera(scene);
      const starfield = new Starfield(skyFixtureStars(100));
      starfield.create(scene);
      const mesh = scene.getMeshByName(STARFIELD_MESH_NAME)!;

      starfield.updateCamera(camera);
      expect(mesh.position.equals(camera.globalPosition)).toBe(true);

      // Move the camera less than positionEpsilon: throttled, mesh stays put.
      const before = mesh.position.clone();
      camera.radius += STARFIELD_CONSTANTS.positionEpsilon / 2;
      camera.getViewMatrix(true);
      starfield.updateCamera(camera);
      expect(mesh.position.equals(before)).toBe(true);

      // Move it decisively: mesh follows.
      camera.radius += 50;
      camera.getViewMatrix(true);
      starfield.updateCamera(camera);
      expect(mesh.position.equals(camera.globalPosition)).toBe(true);
    });

    it('renders correctly with the camera at the origin (sad path)', () => {
      const scene = buildScene();
      // radius 0 puts an ArcRotateCamera exactly at its target: the origin.
      const camera = buildCamera(scene, 0);
      const starfield = new Starfield(skyFixtureStars(500));
      starfield.create(scene);

      expect(() => starfield.updateCamera(camera)).not.toThrow();
      const mesh = scene.getMeshByName(STARFIELD_MESH_NAME)!;
      // Babylon nudges a zero-radius ArcRotateCamera ~1e-4 off its target
      // (degenerate-guard in _getViewMatrix), so assert "at the origin" with a
      // tolerance instead of exact equality.
      expect(mesh.position.length()).toBeLessThan(0.01);
      const indices = mesh.getIndices()!;
      expect(indices.length).toBeGreaterThan(0);
      // No NaNs leaked into the buffers.
      const positions = mesh.getVerticesData('position')!;
      expect(positions.every((value) => Number.isFinite(value))).toBe(true);

      starfield.dispose();
    });

    it('wide FOV (>= cullDisabledFovRad) disables culling entirely', () => {
      const scene = buildScene();
      const camera = buildCamera(scene);
      camera.fov = STARFIELD_CONSTANTS.cullDisabledFovRad + 0.1;
      camera.getViewMatrix(true);
      const starfield = new Starfield(skyFixtureStars(300));
      starfield.create(scene);

      starfield.updateCamera(camera);
      const indices = scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!;
      // No culling: every star contributes its full quad fan.
      expect(indices).toHaveLength(300 * 6);

      starfield.dispose();
    });
  });

  describe('viewport-derived sizing', () => {
    const edgeLength = (positions: ArrayLike<number>): number =>
      Math.hypot(
        positions[3] - positions[0],
        positions[4] - positions[1],
        positions[5] - positions[2],
      );

    it('uses the canvas CSS height when a rendering canvas exists', () => {
      const scene = buildScene();
      const camera = buildCamera(scene);
      const starfield = new Starfield(skyFixtureStars(1));
      starfield.create(scene);

      // A real canvas reports its CSS height directly — no framebuffer math.
      vi.spyOn(engine, 'getRenderingCanvas').mockReturnValue({
        clientHeight: 800,
      } as unknown as HTMLCanvasElement);
      starfield.updateCamera(camera);

      const expectedHalf = starQuadHalfSize(
        camera.fov,
        STARFIELD_CONSTANTS.shellRadius,
        STARFIELD_CONSTANTS.apparentSizePx,
        800,
      );
      const positions = scene.getMeshByName(STARFIELD_MESH_NAME)!.getVerticesData('position')!;
      expect(Math.abs(edgeLength(positions) - expectedHalf * 2) / (expectedHalf * 2)).toBeLessThan(
        1e-4,
      );

      vi.restoreAllMocks();
      starfield.dispose();
    });

    it('falls back to the constant viewport height when neither canvas nor framebuffer reports one', () => {
      const scene = buildScene();
      const camera = buildCamera(scene);
      const starfield = new Starfield(skyFixtureStars(1));
      starfield.create(scene);

      // Zero-size canvas AND zero render height: both CSS-height sources fail,
      // so the fallbackViewportHeightPx constant must keep quads finite.
      vi.spyOn(engine, 'getRenderingCanvas').mockReturnValue({
        clientHeight: 0,
      } as unknown as HTMLCanvasElement);
      const heightSpy = vi.spyOn(engine, 'getRenderHeight').mockReturnValue(0);
      starfield.updateCamera(camera);

      const expectedHalf = starQuadHalfSize(
        camera.fov,
        STARFIELD_CONSTANTS.shellRadius,
        STARFIELD_CONSTANTS.apparentSizePx,
        STARFIELD_CONSTANTS.fallbackViewportHeightPx,
      );
      const positions = scene.getMeshByName(STARFIELD_MESH_NAME)!.getVerticesData('position')!;
      expect(Math.abs(edgeLength(positions) - expectedHalf * 2) / (expectedHalf * 2)).toBeLessThan(
        1e-4,
      );

      heightSpy.mockRestore();
      vi.restoreAllMocks();
      starfield.dispose();
    });

    it('uses aspect 1 when the engine reports a degenerate aspect ratio', () => {
      const scene = buildScene();
      const camera = buildCamera(scene);
      // Degenerate aspect (0 / NaN) must not poison the cull cone: the
      // safeAspect guard substitutes 1 and culling still works.
      vi.spyOn(engine, 'getAspectRatio').mockReturnValue(0);
      const starfield = new Starfield(skyFixtureStars(300));
      starfield.create(scene);

      expect(() => starfield.updateCamera(camera)).not.toThrow();
      const indices = scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!;
      expect(indices.length).toBeGreaterThan(0);
      // Still culled (a 1:1 cone is narrower than the full sky).
      expect(indices.length / 6).toBeLessThan(300);

      vi.restoreAllMocks();
      starfield.dispose();
    });
  });

  describe('sad paths', () => {
    it('setDensity before create is a safe no-op that create() then honors', () => {
      const scene = buildScene();
      const starfield = new Starfield(skyFixtureStars(5));

      // No mesh yet: the early return must not throw…
      expect(() => starfield.setDensity('sparse')).not.toThrow();
      // …and the density sticks: create() applies the sparse index buffer.
      starfield.create(scene);
      const indices = scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!;
      expect(indices).toHaveLength(starfield.starCount * 6);

      starfield.dispose();
    });

    it('empty catalog renders nothing without crashing', () => {
      const scene = buildScene();
      const starfield = new Starfield([]);

      expect(() => starfield.create(scene)).not.toThrow();
      expect(starfield.starCount).toBe(0);
      const mesh = scene.getMeshByName(STARFIELD_MESH_NAME);
      expect(mesh).toBeDefined();
      const positions = mesh!.getVerticesData('position');
      expect(positions === null || positions.length === 0).toBe(true);

      // Camera updates and density switches are no-ops, not crashes.
      const camera = buildCamera(scene);
      expect(() => starfield.updateCamera(camera)).not.toThrow();
      expect(() => starfield.setDensity('sparse')).not.toThrow();
      expect(starfield.starCount).toBe(0);

      starfield.dispose();
    });

    it('dispose removes the mesh and material from the scene', () => {
      const scene = buildScene();
      const starfield = createStarfield(scene, skyFixtureStars(10));

      starfield.dispose();
      expect(scene.getMeshByName(STARFIELD_MESH_NAME)).toBeNull();
      expect(scene.getMaterialByName('starfieldMaterial')).toBeNull();
    });

    it('dispose is idempotent', () => {
      const scene = buildScene();
      const starfield = createStarfield(scene, skyFixtureStars(10));

      starfield.dispose();
      expect(() => starfield.dispose()).not.toThrow();
    });

    it('updateCamera before create is a safe no-op', () => {
      const scene = buildScene();
      const starfield = new Starfield(skyFixtureStars(10));
      const camera = buildCamera(scene);
      expect(() => starfield.updateCamera(camera)).not.toThrow();
    });
  });
});
