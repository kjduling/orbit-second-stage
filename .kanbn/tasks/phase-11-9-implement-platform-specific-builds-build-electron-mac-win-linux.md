---
assigned: Qwen
progress: 0
created: 2026-12-05T01:57:03.126Z
---

# Phase 11.9: Implement platform-specific builds (build:electron:mac/win/linux)

**Task ID:** 11.9
**Phase:** 11 — Electron Native Builds
**Dependencies:** Phase 11.1 (Electron production build), Phase 10.2 (PacketSerializer)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §16 (Implementation Notes — platform-specific Electron builds)
- Consult `design/implementation_plan.md` §15.1 task 11.9

---

**Objective:**
Implement platform-specific build scripts: `build:electron:mac`, `build:electron:win`, `build:electron:linux` that produce distributable packages for each target platform.

**Deliverables:**
- Platform-specific build scripts in package.json
- Working builds for macOS, Windows, Linux

**Architecture Notes:**
- **ECS Integration:** Build scripts are CLI tools (not ECS systems):
  - `npm run build:electron:mac` → Vite build → electron-builder → DMG package for macOS
  - `npm run build:electron:win` → Vite build → electron-builder → NSIS installer for Windows
  - `npm run build:electron:linux` → Vite build → electron-builder → AppImage/DEB for Linux
- **Unity Analogue:** ≈ Unity's Build Pipeline for export to different platforms.

**Subtasks:**
- [ ] Add `build:electron:mac` script: produces DMG package
- [ ] Add `build:electron:win` script: produces NSIS installer
- [ ] Add `build:electron:linux` script: produces AppImage/DEB
- [ ] Test each build script on current platform
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - macOS build: produces working DMG package
  - Windows build: produces working NSIS installer
  - Linux build: produces working AppImage/DEB
- **Sad paths:**
  - Build fails on unsupported platform: logs error, exits gracefully

**Completion Criteria:** All platform-specific builds produce working distributable packages.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Add build:electron:mac script: produces DMG package
- [ ] Add build:electron:win script: produces NSIS installer
- [ ] Add build:electron:linux script: produces AppImage/DEB
- [ ] Test each build script on current platform
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:57:03.126Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
