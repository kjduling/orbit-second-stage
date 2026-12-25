---
tags:
  - feature
  - medium
  - phase-2-solar-system
progress: 0
created: 2026-12-25T01:48:29.208Z
updated: 2026-12-25T02:27:49.771Z
---

# Add the Saturn ring

**Why:** Spec §12 lists exactly four planetary rings. RingView (shared renderer) exists; this ticket wires the Saturn ring's data row, texture, and end-to-end verification.

**Data (spec §12):** primary = Saturn (index 13), inner radius 74,400 km, outer radius 140,154 km (both ÷6000 → world units by RingView).

**Texture:** EXISTS: public/textures/2k_saturn_ring_alpha.png (standard alpha PNG). Use it; confirm the alpha-gaps and seam look right against doc reference visuals if available from ~/Dev/orbit.

**Read first:** docs/game_specification.md §12; the RingView ticket's decisions (alpha mode, quirk #11 V-flip handling).

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. The sim layer (src/sim) must stay Babylon-free and DOM-free.

## Sub-tasks

- [ ] Add the Saturn ring row (primary index 13, inner 74400 km, outer 140154 km) to the ring data source (data/solar-system.json rings section or a rings JSON — follow whichever the RingView ticket established)
- [ ] Resolve the Saturn ring texture per the note above; if sourcing a new file, add it to public/textures/ and update public/textures/ATTRIBUTION.md
- [ ] Verify rendering: ring appears around Saturn at the correct radii, oriented in Saturn's obliquity plane, alpha gaps correct, no depth-write artifacts
- [ ] Verify visibility gates: hidden when the primary is hidden (mission override), culled beyond range2 > 200², r toggle hides/shows
- [ ] Verify the quirk #11 V-flip behavior matches the RingView decision (shimmer present/preserved or consciously fixed)
- [ ] Add or extend data-validation tests asserting the ring row values match spec §12
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-ring-view-annulus-renderer](implement-the-ring-view-annulus-renderer.md)
- [blocks assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [blocks render-and-verify-the-saturn-planet](render-and-verify-the-saturn-planet.md)

## History

- type: created
  date: 2026-12-25T01:48:29.208Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
