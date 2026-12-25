---
tags:
  - feature
  - medium
  - phase-2-solar-system
progress: 0
created: 2026-12-25T01:48:29.144Z
updated: 2026-12-25T02:27:48.959Z
---

# Add the Jupiter ring

**Why:** Spec §12 lists exactly four planetary rings. RingView (shared renderer) exists; this ticket wires the Jupiter ring's data row, texture, and end-to-end verification.

**Data (spec §12):** primary = Jupiter (index 8), inner radius 102,000 km, outer radius 129,130 km (both ÷6000 → world units by RingView).

**Texture:** NO file yet (maps/jupring.ppm in the original is not ported). Source or generate a 256×8-style ring alpha map — options: Solar System Scope ring material, or derive banding from 2k_jupiter.jpg. Document the choice; update ATTRIBUTION.md if sourced.

**Read first:** docs/game_specification.md §12; the RingView ticket's decisions (alpha mode, quirk #11 V-flip handling).

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. The sim layer (src/sim) must stay Babylon-free and DOM-free.

## Sub-tasks

- [ ] Add the Jupiter ring row (primary index 8, inner 102000 km, outer 129130 km) to the ring data source (data/solar-system.json rings section or a rings JSON — follow whichever the RingView ticket established)
- [ ] Resolve the Jupiter ring texture per the note above; if sourcing a new file, add it to public/textures/ and update public/textures/ATTRIBUTION.md
- [ ] Verify rendering: ring appears around Jupiter at the correct radii, oriented in Jupiter's obliquity plane, alpha gaps correct, no depth-write artifacts
- [ ] Verify visibility gates: hidden when the primary is hidden (mission override), culled beyond range2 > 200², r toggle hides/shows
- [ ] Verify the quirk #11 V-flip behavior matches the RingView decision (shimmer present/preserved or consciously fixed)
- [ ] Add or extend data-validation tests asserting the ring row values match spec §12
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-ring-view-annulus-renderer](implement-the-ring-view-annulus-renderer.md)
- [blocks render-and-verify-the-jupiter-planet](render-and-verify-the-jupiter-planet.md)

## History

- type: created
  date: 2026-12-25T01:48:29.144Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
