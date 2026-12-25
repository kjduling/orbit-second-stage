---
tags:
  - feature
  - medium
  - phase-4-combat
progress: 0
created: 2026-12-25T03:18:49.829Z
updated: 2026-12-25T06:58:23.699Z
---

# Implement AudioService with the three sound channels

**Why:** Spec §22 — three non-positional, pre-cached samples with single-instance semantics: SOUND_FIRE (phaser.wav, every launch), SOUND_BOOM (explosion1.wav, every explosion), SOUND_COMM (communicator.wav, every center message except while typing). The plan also requires the sim-side AudioBus INTERFACE so World never depends on Babylon audio (and future network replays stay possible).

**What:**
- `src/sim/AudioBus.ts` — the abstract interface (playFire/playBoom/playComm) in the SIM layer (pure TS)
- `src/services/AudioService.ts` — Babylon AudioEngine/Sound implementation of AudioBus: pre-cache the three WAVs from public/audio/ (WAV ticket), single instance per sound (a sound is NOT restarted while already playing — §22 rule), e key toggles all sound (toggle method + hook; key wiring phase-8)
- **Browser constraint:** Web Audio requires a user gesture before playback — AudioService defers the first sound until the first user input (document; test the deferral branch)
- Wire the seams: MissilePool SOUND_FIRE, ExplosionView SOUND_BOOM (this ticket or the integration pass — document where each hook landed)

**Read first:** docs/game_specification.md §22, §5.1 (e key); implementation_plan.md "Files → AudioBus.ts / AudioService.ts" + Phase 1 browser constraints.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/AudioBus.ts interface (pure TS, sim layer) and src/services/AudioService.ts Babylon implementation
- [ ] Pre-cache the three WAVs; implement single-instance-per-sound semantics (no restart while playing)
- [ ] Implement the Web Audio user-gesture deferral (first sound waits for first input) with a testable branch
- [ ] Implement the sound toggle method (e-key wiring noted for phase-8) and wire SOUND_FIRE/SOUND_BOOM/SOUND_COMM seams (document hook sites)
- [ ] Add tests: AudioBus contract, single-instance rule, gesture deferral branches, toggle behavior (Babylon audio mocked)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on copy-the-three-original-wav-sound-files-into-public-audio](copy-the-three-original-wav-sound-files-into-public-audio.md)
- [blocks implement-the-center-message](implement-the-center-message.md)
- [blocks add-the-loading-screen-and-audio-gesture-handling](add-the-loading-screen-and-audio-gesture-handling.md)

## History

- type: created
  date: 2026-12-25T03:18:49.829Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
