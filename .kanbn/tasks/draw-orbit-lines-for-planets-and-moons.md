---
tags:
  - feature
  - high
  - phase-2-solar-system
progress: 0
created: 2026-12-25T01:48:29.005Z
updated: 2026-12-25T02:27:53.636Z
---

# Draw orbit lines for planets and moons

**Why:** Spec §11.2 defines the orbit-line visualization (o toggle): 360-segment line loops showing each body's orbital path. They are a core navigation aid and a parity item against the original's look.

**What:** Orbit-line rendering driven by Planet sim state:
- Planets orbiting Sol: blue 360-segment line loops at their dist in the orbital plane
- Moons: cyan loops around the primary, transformed by the primary's obliquity (they live in the primary's equatorial plane); moon orbit lines only drawn when the primary is within 200 u
- Hidden planets: no orbit line
- `o` key toggle (state hook now; key wiring lands with the phase-8 toggle ticket — expose setOrbitLinesEnabled)
- Rebuild/refresh when a planet is repositioned or radius-changed by mission overrides (§20.4) — at minimum document the refresh seam

**Implementation note:** Babylon LinesMesh/GreasePencil or a custom line-loop mesh — pick one, document why; must be cheap (static geometry per body, transformed not rebuilt each frame where possible).

**Read first:** docs/game_specification.md §11.2 (orbit lines paragraph), §5.1 (o/O keys); implementation_plan.md "Files → src/render/PlanetView.ts" (orbit lines listed there — decide whether they live in PlanetView or a sibling OrbitLines.ts and document).

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. The sim layer (src/sim) must stay Babylon-free and DOM-free.

## Sub-tasks

- [ ] Implement orbit-line meshes (360 segments) for all Sol-orbiting planets in blue at the correct dist
- [ ] Implement moon orbit lines in cyan around each primary, rotated into the primary obliquity plane, gated to primary-within-200u visibility
- [ ] Hide lines for hidden planets; handle isStar (Sol has no orbit line)
- [ ] Expose setOrbitLinesEnabled toggle (o key wires in phase-8) with Logger debug on state change
- [ ] Handle mission reposition/radius overrides via a documented refresh seam (§20.4)
- [ ] Add tests (NullEngine where mesh creation is involved; pure visibility-gate logic tested without): visibility gates, obliquity transform orientation, toggle behavior, reposition refresh
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [blocks assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [blocks render-and-verify-the-mercury-planet](render-and-verify-the-mercury-planet.md)
- [blocks render-and-verify-the-venus-planet](render-and-verify-the-venus-planet.md)
- [blocks render-and-verify-the-earth-planet](render-and-verify-the-earth-planet.md)
- [blocks render-and-verify-the-moon-moon](render-and-verify-the-moon-moon.md)
- [blocks render-and-verify-the-mars-planet](render-and-verify-the-mars-planet.md)
- [blocks render-and-verify-the-phobos-moon](render-and-verify-the-phobos-moon.md)
- [blocks render-and-verify-the-deimos-moon](render-and-verify-the-deimos-moon.md)
- [blocks render-and-verify-the-jupiter-planet](render-and-verify-the-jupiter-planet.md)
- [blocks render-and-verify-the-io-moon](render-and-verify-the-io-moon.md)
- [blocks render-and-verify-the-europa-moon](render-and-verify-the-europa-moon.md)
- [blocks render-and-verify-the-ganymede-moon](render-and-verify-the-ganymede-moon.md)
- [blocks render-and-verify-the-callisto-moon](render-and-verify-the-callisto-moon.md)
- [blocks render-and-verify-the-saturn-planet](render-and-verify-the-saturn-planet.md)
- [blocks render-and-verify-the-mimas-moon](render-and-verify-the-mimas-moon.md)
- [blocks render-and-verify-the-enceladus-moon](render-and-verify-the-enceladus-moon.md)
- [blocks render-and-verify-the-tethys-moon](render-and-verify-the-tethys-moon.md)
- [blocks render-and-verify-the-dione-moon](render-and-verify-the-dione-moon.md)
- [blocks render-and-verify-the-rhea-moon](render-and-verify-the-rhea-moon.md)
- [blocks render-and-verify-the-titan-moon](render-and-verify-the-titan-moon.md)
- [blocks render-and-verify-the-iapetus-moon](render-and-verify-the-iapetus-moon.md)
- [blocks render-and-verify-the-uranus-planet](render-and-verify-the-uranus-planet.md)
- [blocks render-and-verify-the-miranda-moon](render-and-verify-the-miranda-moon.md)
- [blocks render-and-verify-the-ariel-moon](render-and-verify-the-ariel-moon.md)
- [blocks render-and-verify-the-umbriel-moon](render-and-verify-the-umbriel-moon.md)
- [blocks render-and-verify-the-titania-moon](render-and-verify-the-titania-moon.md)
- [blocks render-and-verify-the-oberon-moon](render-and-verify-the-oberon-moon.md)
- [blocks render-and-verify-the-neptune-planet](render-and-verify-the-neptune-planet.md)
- [blocks render-and-verify-the-triton-moon](render-and-verify-the-triton-moon.md)
- [blocks render-and-verify-the-proteus-moon](render-and-verify-the-proteus-moon.md)
- [blocks render-and-verify-the-pluto-planet](render-and-verify-the-pluto-planet.md)
- [blocks render-and-verify-the-charon-moon](render-and-verify-the-charon-moon.md)
- [blocks render-and-verify-the-charon2-joke-body](render-and-verify-the-charon2-joke-body.md)
- [blocks render-and-verify-the-new-joke-body](render-and-verify-the-new-joke-body.md)

## History

- type: created
  date: 2026-12-25T01:48:29.005Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
