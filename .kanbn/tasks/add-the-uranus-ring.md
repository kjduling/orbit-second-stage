---
tags:
  - feature
  - medium
  - phase-2-solar-system
progress: 0
created: 2026-12-25T01:48:29.271Z
updated: 2026-12-25T02:27:51.174Z
---

# Add the Uranus ring

**Why:** Spec §12 lists exactly four planetary rings. RingView (shared renderer) exists; this ticket wires the Uranus ring's data row, texture, and end-to-end verification.

**Data (spec §12):** primary = Uranus (index 21), inner radius 38,949 km, outer radius 50,271 km (both ÷6000 → world units by RingView).

**Texture:** NO file yet (maps/uraring.ppm not ported). Uranus rings are faint — a sparse, mostly-transparent map is authentic. Source or generate; document; update ATTRIBUTION.md if sourced.

**Read first:** docs/game_specification.md §12; the RingView ticket's decisions (alpha mode, quirk #11 V-flip handling).

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. The sim layer (src/sim) must stay Babylon-free and DOM-free.

## Sub-tasks

- [ ] Add the Uranus ring row (primary index 21, inner 38949 km, outer 50271 km) to the ring data source (data/solar-system.json rings section or a rings JSON — follow whichever the RingView ticket established)
- [ ] Resolve the Uranus ring texture per the note above; if sourcing a new file, add it to public/textures/ and update public/textures/ATTRIBUTION.md
- [ ] Verify rendering: ring appears around Uranus at the correct radii, oriented in Uranus's obliquity plane, alpha gaps correct, no depth-write artifacts
- [ ] Verify visibility gates: hidden when the primary is hidden (mission override), culled beyond range2 > 200², r toggle hides/shows
- [ ] Verify the quirk #11 V-flip behavior matches the RingView decision (shimmer present/preserved or consciously fixed)
- [ ] Add or extend data-validation tests asserting the ring row values match spec §12
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-ring-view-annulus-renderer](implement-the-ring-view-annulus-renderer.md)
- [blocks render-and-verify-the-uranus-planet](render-and-verify-the-uranus-planet.md)

## History

- type: created
  date: 2026-12-25T01:48:29.271Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
