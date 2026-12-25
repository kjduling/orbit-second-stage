---
tags:
  - feature
  - high
  - phase-2-solar-system
progress: 0
created: 2026-12-25T01:48:29.072Z
updated: 2026-12-25T01:48:29.388Z
---

# Implement the RingView annulus renderer

**Why:** Spec §12 defines four planetary rings (Jupiter/Saturn/Uranus/Neptune). RingView is the shared renderer; the four per-ring tickets then wire data + textures + verification. The original's ring rendering has several deliberate quirks that must be transcribed or consciously fixed.

**What:** `src/render/RingView.ts` — composed view rendering one ring attached to a primary Planet:
- Geometry: single-sided quad-strip annulus (32 sectors default) from inner to outer radius (km ÷ 6000), rotated into the primary's obliquity plane
- Material: UNLIT (constant brightness), alpha-blended, depth-write OFF, backface culling OFF (drawn one-sided)
- Texture semantics (§12): alpha comes from the BLUE channel of the source map; the seam column is forced fully transparent. The existing 2k_saturn_ring_alpha.png is already an alpha PNG — support both "alpha in blue channel of RGB map" (original semantics) and standard alpha textures; document which mode each ring uses
- Quirk #11 (§25): the original alternates the texture V coordinate per sector pair (parity flip 0↔1), producing a subtle stripe shimmer. Preserve-or-fix decision required; recommend preserve + `@quirk §25.11` unless it looks wrong against references — record the decision
- Visibility: hidden when the primary is hidden or beyond range2 > 200²; global `r` toggle hook (setRingsEnabled)
- Culling per §3.4 ring cull rule

**Read first:** docs/game_specification.md §12, §25 item 11; implementation_plan.md "Files → src/render/RingView.ts".

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. The sim layer (src/sim) must stay Babylon-free and DOM-free.

## Sub-tasks

- [ ] Create src/render/RingView.ts: quad-strip annulus geometry (32 sectors), obliquity-plane rotation, unlit alpha-blended material with depth-write OFF and culling OFF
- [ ] Implement texture handling: blue-channel-as-alpha semantics per §12 plus standard alpha texture support; document per-mode usage
- [ ] Implement quirk #11 V-parity flip with an explicit preserve/fix decision + @quirk JSDoc
- [ ] Implement visibility gates: primary hidden, range2 > 200² cull, global rings toggle hook
- [ ] Add tests/render/RingView.test.ts (NullEngine): geometry radii conversion (km÷6000), obliquity rotation, visibility gates, toggle, dispose
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [blocks add-the-jupiter-ring](add-the-jupiter-ring.md)
- [blocks add-the-saturn-ring](add-the-saturn-ring.md)
- [blocks add-the-uranus-ring](add-the-uranus-ring.md)
- [blocks add-the-neptune-ring](add-the-neptune-ring.md)

## History

- type: created
  date: 2026-12-25T01:48:29.072Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
