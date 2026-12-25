---
created: 2026-12-25T01:27:17.005Z
updated: 2026-12-25T03:18:49.922Z
tags:
  - feature
  - medium
  - phase-1-foundation
progress: 0
---

# Copy the three original WAV sound files into public/audio/

**Why:** Spec §22 defines exactly three non-positional sounds: SOUND_FIRE (phaser.wav — every missile launch), SOUND_BOOM (explosion1.wav — every explosion), SOUND_COMM (communicator.wav — every center-screen message). The implementation plan lists these as the remaining asset gap ("Not yet in repo"). AudioService (phase-4-combat) consumes them from public/audio/.

**What:** Copy the three WAVs from the original game repo at ~/Dev/orbit/sounds/ (REFERENCE ONLY — never modify the original repo) into `public/audio/` with their original names.

**Browser constraint:** verify each file actually plays in a browser (WAV PCM is safest). If any file is an exotic format, convert to standard WAV/OGG (coding standards §6 allows WAV/OGG/MP3) and note the conversion.

**NOTE:** These will be placeholder files, so copy over with a prefix of "ph_" as these must be replaced with CC0 sounds.

**Attribution:** these sounds are part of the GPL v2 original — the phase-10 license/audit ticket tracks compliance; just make sure nothing here makes it worse.

## Sub-tasks

- [ ] Copy phaser.wav, explosion1.wav, communicator.wav from ~/Dev/orbit/sounds/ to public/audio/ (read-only use of the original repo)
- [ ] Verify each file loads and plays in a browser (format/header check + manual listen)
- [ ] Confirm sample rates/formats are browser-compatible; convert only if needed and document the conversion
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [blocks implement-audio-service-with-the-three-sound-channels](implement-audio-service-with-the-three-sound-channels.md)

## History

- type: created
  date: 2026-12-25T01:27:17.005Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
