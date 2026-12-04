---
tags:
  - 'phase:5'
  - 'type:feature'
  - 'priority:critical'
  - 'area:integration'
progress: 0
created: 2026-12-02T05:49:39.493Z
updated: 2026-12-02T06:23:50.348Z
---

# INT-2: Full test suite across all workspaces — verify game compiles and runs

**Task ID:** INT-2
**Phase:** 5 — Integration
**Dependencies:** INT-1 (all integration changes must be applied first)

---

**Objective:**
Run the full test suite across all workspaces (@orbit/engine, @orbit/logger) and verify the game compiles and runs. This is the final gate before the ECS integration is considered complete.

---

⚠️ This is the final gate. Do not consider the ECS integration complete until this passes. If any tests fail, fix them and re-run.

## Sub-tasks

- [ ] Run npm test -w @orbit/engine — all engine tests pass (135+ from zurn + new ECS tests)
- [ ] Run npm test -w @orbit/logger — logger tests pass
- [ ] Run root-level tests (if any game code tests exist)
- [ ] Run npm run build from root — full monorepo build succeeds
- [ ] Verify game launches in browser with no console errors
- [ ] Verify stage loading works (create a minimal test stage)
- [ ] Document any remaining issues or known limitations

## Relations

- [depends-on int-1-update-barrel-exports-rewrite-orbit-index-ts-remove-old-timer-logger](int-1-update-barrel-exports-rewrite-orbit-index-ts-remove-old-timer-logger.md)

## History

- type: created
  date: 2026-12-02T05:49:39.493Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
