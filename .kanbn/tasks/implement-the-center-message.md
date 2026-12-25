---
tags:
  - feature
  - medium
  - phase-5-hud
progress: 0
created: 2026-12-25T04:07:39.265Z
updated: 2026-12-25T05:37:10.686Z
---

# Implement the CenterMessage

**Why:** Spec §18.2 — the orange mid-screen message is how the game talks: briefings, event messages, death messages, mission chaining. Its newline escape (literal backslash), wrapping, and 30 s lifetime are all parity items, and every mission ticket depends on it.

**What:** `src/hud/CenterMessage.ts`:
- Orange (1.0, 0.5, 0.0) text centered vertically around mid-screen; short messages centered horizontally; long messages wrapped at ¾ screen width from a ⅛-screen left margin
- **Newline escape is a literal backslash `\` in the source string** (mission files use it; rendered as a line break) — transcribe exactly
- Word-wrap at spaces for over-long lines
- Lifetime MSG_MAXAGE = 30 s; m toggles hide/show (key wiring phase-8); typing pauses aging (TextInput phase-8 — seam now)
- Each new message plays SOUND_COMM (communicator blip) if sound on, EXCEPT while typing (AudioBus seam from phase-4)
- Mission briefings reuse this element (phase-6 briefing ticket)
- API: showMessage(text) — also the target of the event `message` action (phase-6)

**Read first:** docs/game_specification.md §18.2, §20.6 (briefing), §22 (SOUND_COMM), §5.1 (m/b keys); ~/Dev/orbit/doc/center.gif.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. — escaping/wrap/aging logic as pure functions with an injectable clock.

## Sub-tasks

- [ ] Implement orange mid-screen message with centering, ¾-width wrap from ⅛ margin, and word-wrap at spaces
- [ ] Implement the literal-backslash newline escape rendering per §18.2
- [ ] Implement 30 s lifetime with m-toggle hide/show and the typing-pauses-aging seam
- [ ] Implement SOUND_COMM hook on new messages (suppressed while typing) via the AudioBus seam
- [ ] Expose showMessage(text) as the event-message + briefing target API
- [ ] Add tests: backslash-newline parsing, wrap behavior at boundaries, 30 s expiry (injectable clock), toggle + typing-pause branches, sound-hook suppression
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on scaffold-hud-manager-with-the-advanced-dynamic-texture](scaffold-hud-manager-with-the-advanced-dynamic-texture.md)
- [depends-on implement-audio-service-with-the-three-sound-channels](implement-audio-service-with-the-three-sound-channels.md)
- [blocks wire-the-event-system-triggers-and-the-command-pattern-action-plumbing](wire-the-event-system-triggers-and-the-command-pattern-action-plumbing.md)
- [blocks display-mission-briefings-on-load](display-mission-briefings-on-load.md)

## History

- type: created
  date: 2026-12-25T04:07:39.265Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
