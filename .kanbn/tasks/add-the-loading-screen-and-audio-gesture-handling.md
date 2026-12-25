---
tags:
  - feature
  - medium
  - phase-10-polish
progress: 0
created: 2026-12-25T06:58:22.422Z
updated: 2026-12-25T07:10:12.690Z
---

# Add the loading screen and audio-gesture handling

**Why:** Two release realities: (1) first load fetches textures/models/missions — a blank canvas looks broken; (2) browsers block audio until a user gesture, so the three WAV channels (spec 22) stay silent until the first click/keypress. Both are v1.0 blockers per implementation_plan.md step 14.

**What:**
- Loading screen: branded ORBIT surface with progress (asset preload manifest), fades into the first frame; never blocks the XR path
- Audio unlock: resume the AudioContext on first user gesture; document the gesture; verify SOUND_FIRE/BOOM/COMM play after unlock, and the e-key toggle state survives the unlock

**Read first:** implementation_plan.md step 14; docs/game_specification.md 22; the AudioService ticket.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Build the loading screen with asset-preload progress and fade-in
- [ ] Implement audio-gesture unlock with AudioContext resume + state preservation
- [ ] Verify all three sound channels play post-unlock; e-key toggle intact
- [ ] Add tests for the preload-manifest logic where pure
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md — loading path and audio behave in-session

## Relations

- [depends-on implement-audio-service-with-the-three-sound-channels](implement-audio-service-with-the-three-sound-channels.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [blocks run-cross-browser-qa-on-the-web-build](run-cross-browser-qa-on-the-web-build.md)
- [blocks ship-v1-0-to-the-static-host-with-the-mission-checklist](ship-v1-0-to-the-static-host-with-the-mission-checklist.md)

## History

- type: created
  date: 2026-12-25T06:58:22.422Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
