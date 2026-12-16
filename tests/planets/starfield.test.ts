import { describe, it, expect, beforeAll } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine';
import { Scene } from '@babylonjs/core/scene';
import { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import catalogRaw from '../../data/starfield/stars.csv?raw';
import {
  Starfield,
  createStarfield,
  parseStarCatalog,
  raDecToUnitVector,
  magnitudeToBrightness,
  magnitudeToColor,
  computeVisibleStarIndices,
  STARFIELD_CONSTANTS,
  STARFIELD_MESH_NAME,
  type StarRecord,
} from '../../src/planets/Starfield';

/**
 * Phase 1.2 starfield tests — the ticket's full matrix:
 * happy paths (dense/sparse counts, brightest-white/dimmest-reddish colors,
 * behind-camera culling, density switching, depth order) and sad paths (empty
 * catalog, invalid magnitudes clamped, camera at origin).
 *
 * NullEngine + real Scene/Camera, no mocks — same pattern as the prototype
 * tests. Pure functions are tested directly; integration assertions read actual
 * vertex/index buffers off the mesh.
 */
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
    const next = () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 0x100000000;
    };
    return Array.from({ length: count }, () => ({
      raDeg: next() * 360,
      decDeg: (Math.asin(2 * next() - 1) * 180) / Math.PI,
      magnitude: 2 + next() * 6.5,
    }));
  }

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
      for (const star of skyFixtureStars(50)) {
        const [x, y, z] = raDecToUnitVector(star.raDeg, star.decDeg);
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

  describe('integration with the bundled catalog', () => {
    it('dense mode creates a points-cloud mesh with 65K+ stars', () => {
      const scene = buildScene();
      const starfield = createStarfield(scene);

      expect(starfield.starCount).toBeGreaterThanOrEqual(65_000);
      const mesh = scene.getMeshByName(STARFIELD_MESH_NAME);
      expect(mesh).toBeDefined();
      const positions = mesh!.getVerticesData('position');
      expect(positions).not.toBeNull();
      expect(positions!.length / 3).toBe(starfield.starCount);

      const material = mesh!.material as StandardMaterial;
      expect(material.pointsCloud).toBe(true);
      expect(material.disableLighting).toBe(true);
      expect(material.pointSize).toBe(STARFIELD_CONSTANTS.pointSize);

      starfield.dispose();
    });

    it('brightest vertex is RGB(1,1,1) and the dimmest vertex is reddish', () => {
      const scene = buildScene();
      const starfield = createStarfield(scene);
      const colors = scene.getMeshByName(STARFIELD_MESH_NAME)!.getVerticesData('color')!;
      const vertexCount = colors.length / 4;

      // Storage is dimmest-first: vertex 0 is the dimmest, last is brightest.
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

      // Before any updateCamera the index buffer covers exactly the sparse range.
      const indices = Array.from(scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!);
      expect(indices).toHaveLength(expectedSparse);
      expect(indices.every((index, i) => index === denseCount - expectedSparse + i)).toBe(true);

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

    it('index buffer is ascending — brightest stars draw last', () => {
      const scene = buildScene();
      const starfield = createStarfield(scene);
      const indices = Array.from(scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!);

      for (let i = 1; i < indices.length; i += 1) {
        expect(indices[i]).toBeGreaterThan(indices[i - 1]);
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
      // vertex indices match fixture order (0=ahead, 1=behind, 2=side).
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
      expect(indices).toContain(0); // ahead — visible
      expect(indices).not.toContain(1); // behind — culled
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
      // everything — lastCosLimit used to stay -1 after updateCamera, so a
      // density switch silently disabled culling until the camera moved again.
      starfield.setDensity('dense');
      const indices = Array.from(scene.getMeshByName(STARFIELD_MESH_NAME)!.getIndices()!);
      expect(indices).toContain(0); // ahead — visible
      expect(indices).not.toContain(1); // behind — still culled after the switch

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
      expect(indices.length).toBeLessThan(2000 * 0.6);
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
      expect(indices).toHaveLength(300);

      starfield.dispose();
    });
  });

  describe('sad paths', () => {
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

    it('updateCamera before create is a safe no-op', () => {
      const scene = buildScene();
      const starfield = new Starfield(skyFixtureStars(10));
      const camera = buildCamera(scene);
      expect(() => starfield.updateCamera(camera)).not.toThrow();
    });
  });
});
