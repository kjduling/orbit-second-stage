---
tags:
  - feature
  - medium
  - phase-2-solar-system
progress: 0
created: 2026-12-25T01:48:29.330Z
updated: 2026-12-25T02:27:52.402Z
---

# Add the Neptune ring

**Why:** Spec §12 lists exactly four planetary rings. RingView (shared renderer) exists; this ticket wires the Neptune ring's data row, texture, and end-to-end verification.

**Data (spec §12):** primary = Neptune (index 27), inner radius 42,000 km, outer radius 63,000 km (both ÷6000 → world units by RingView).

**Texture:** NO file yet (maps/nepring.ppm not ported). Source or generate; document; update ATTRIBUTION.md if sourced.

**Read first:** docs/game_specification.md §12; the RingView ticket's decisions (alpha mode, quirk #11 V-flip handling).

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. The sim layer (src/sim) must stay Babylon-free and DOM-free.

## Sub-tasks

- [ ] Add the Neptune ring row (primary index 27, inner 42000 km, outer 63000 km) to the ring data source (data/solar-system.json rings section or a rings JSON — follow whichever the RingView ticket established)
- [ ] Resolve the Neptune ring texture per the note above; if sourcing a new file, add it to public/textures/ and update public/textures/ATTRIBUTION.md
- [ ] Verify rendering: ring appears around Neptune at the correct radii, oriented in Neptune's obliquity plane, alpha gaps correct, no depth-write artifacts
- [ ] Verify visibility gates: hidden when the primary is hidden (mission override), culled beyond range2 > 200², r toggle hides/shows
- [ ] Verify the quirk #11 V-flip behavior matches the RingView decision (shimmer present/preserved or consciously fixed)
- [ ] Add or extend data-validation tests asserting the ring row values match spec §12
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-ring-view-annulus-renderer](implement-the-ring-view-annulus-renderer.md)
- [blocks render-and-verify-the-neptune-planet](render-and-verify-the-neptune-planet.md)

## History

- type: created
  date: 2026-12-25T01:48:29.330Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
