---
assigned: Qwen
progress: 0
created: 2026-12-05T01:28:32.219Z
---

# Phase 9.7: Implement SoundManager (play weapon sounds, shield hits, explosions)

**Task ID:** 9.7
**Phase:** 9 — Save System & Polish
**Dependencies:** Phase 9.1 (LocalSaveManager), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §12 (Polish — sound effects: weapon sounds, shield hits, explosions)
- Consult `design/implementation_plan.md` §13.1 task 9.7

---

**Objective:**
Implement the SoundManager: event-driven audio system that plays sound effects triggered by ECS events. Subscribes to EventBus for weapon fire, target destroyed, shield hit, and other audio cues.

**Deliverables:**
- `src/audio/SoundManager.ts` — sound effects manager
- `tests/audio/sound-manager.test.ts` — SoundManager tests

**Architecture Notes:**
- **ECS Integration:** SoundManager subscribes to EventBus events:
  - `"WeaponFired"` → plays weapon sound clip
  - `"TargetDestroyed"` → plays explosion sound
  - `"ShieldHit"` → plays shield hit sound
  - Each sound is triggered by ECS events, not direct calls from game code
- **Data Flow:** EventBus event → SoundManager.play(soundClip) → AudioSystem plays sound → sound completes.

**Subtasks:**
- [ ] Implement sound clip registry (map of sound name to audio buffer)
- [ ] Subscribe to WeaponFired event → play weapon sound
- [ ] Subscribe to TargetDestroyed event → play explosion sound
- [ ] Subscribe to ShieldHit event → play shield hit sound
- [ ] Implement volume control via Settings component
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Weapon fired: weapon sound plays correctly
  - Target destroyed: explosion sound plays correctly
  - Shield hit: shield hit sound plays correctly
  - Volume change: sound volume adjusts based on Settings
- **Sad paths:**
  - Sound file missing: ignored, no crash
  - Null event listener: ignored, no crash

**Completion Criteria:** Sound effects play correctly on events. Volume control works.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement sound clip registry (map of sound name to audio buffer)
- [ ] Subscribe to WeaponFired event → play weapon sound
- [ ] Subscribe to TargetDestroyed event → play explosion sound
- [ ] Subscribe to ShieldHit event → play shield hit sound
- [ ] Implement volume control via Settings component
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:28:32.219Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
