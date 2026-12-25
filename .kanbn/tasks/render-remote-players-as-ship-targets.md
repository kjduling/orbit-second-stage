---
tags:
  - feature
  - low
  - phase-13-multiplayer
progress: 0
created: 2026-12-25T07:10:12.280Z
updated: 2026-12-25T07:10:14.134Z
---

# Render remote players as ship targets

**Why:** Spec 24/19.3 — remote players appear as ships (the network rescale to bounding radius 0.030 is the documented convention, dormant since ShipView). Remote state arrives as target-like entities rendered through the existing ShipView + name plumbing.

**What:**
- Remote player entities surfaced through the target/render pipeline (ShipView GLB, names, radar blips with the MP color rules)
- Apply the 0.030 network rescale (ShipView left the seam dormant)
- Local player stays first-person/cockpit per the XR pivot convention; remotes render as ships

**Read first:** docs/game_specification.md 24, 19.3; the ShipView dormant-rescale JSDoc.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Surface remote players through the target render pipeline (ShipView + names + radar)
- [ ] Apply the 0.030 network rescale via the ShipView seam
- [ ] Add tests for the remote-entity mapping; two-instance live verification of ships appearing
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-host-authoritative-world-sync](implement-host-authoritative-world-sync.md)
- [depends-on spawn-mission-objects-into-the-target-pool](spawn-mission-objects-into-the-target-pool.md)
- [blocks verify-network-play-against-the-section-24-reference](verify-network-play-against-the-section-24-reference.md)

## History

- type: created
  date: 2026-12-25T07:10:12.280Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
