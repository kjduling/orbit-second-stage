---
assigned: Qwen
progress: 0
created: 2026-12-05T01:57:03.236Z
---

# Phase 11.12: Implement AutoUpdater (check for updates, download, install)

**Task ID:** 11.12
**Phase:** 11 — Electron Native Builds
**Dependencies:** Phase 11.1 (Electron production build), Phase 10.2 (PacketSerializer)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §16 (Implementation Notes — auto-updater in Electron)
- Consult `design/implementation_plan.md` §15.1 task 11.12

---

**Objective:**
Implement the AutoUpdater: checks for updates on app launch, downloads new versions, and installs them. Uses electron-updater for automatic update management.

**Deliverables:**
- `src/native/AutoUpdater.ts` — auto-update system
- `tests/native/auto-updater.test.ts` — AutoUpdater tests

**Architecture Notes:**
- **ECS Integration:** AutoUpdater is an Electron main process module:
  - On app launch: checks for updates via electron-updater
  - If update available: downloads in background, prompts user to restart
  - User accepts: installs update and restarts application
  - Update server: GitHub Releases or custom S3 bucket
- **Unity Analogue:** ≈ Unity's UnityWebRequest for downloading updates. In Electron, electron-updater handles the entire update lifecycle.

**Subtasks:**
- [ ] Integrate electron-updater package
- [ ] Implement update check on app launch
- [ ] Implement download and install flow
- [ ] Display update notification UI
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Auto-update: checks for updates, downloads and installs new version
  - Update available: notification displayed to user
  - User accepts: app restarts with new version
- **Sad paths:**
  - Auto-update check fails: logs warning, continues with current version
  - No internet connection: logs warning, no crash

**Completion Criteria:** AutoUpdater checks for updates correctly. Updates download and install properly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Integrate electron-updater package
- [ ] Implement update check on app launch
- [ ] Implement download and install flow
- [ ] Display update notification UI
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:57:03.236Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
