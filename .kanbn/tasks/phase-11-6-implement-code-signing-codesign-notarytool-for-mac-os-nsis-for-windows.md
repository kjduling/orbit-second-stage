---
assigned: Qwen
progress: 0
created: 2026-12-05T01:57:02.943Z
---

# Phase 11.6: Implement CodeSigning (codesign, notarytool for macOS; NSIS for Windows)

**Task ID:** 11.6
**Phase:** 11 — Electron Native Builds
**Dependencies:** Phase 11.1 (Electron production build), Phase 10.2 (PacketSerializer)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §16 (Implementation Notes — code signing for Electron builds)
- Consult `design/implementation_plan.md` §15.1 task 11.6

---

**Objective:**
Implement CodeSigning: code signing and notarization for macOS, Windows installer configuration (NSIS), and Linux AppImage/DEB packaging. Ensures distributable packages are properly signed and verified.

**Deliverables:**
- `src/native/CodeSigning.ts` — code signing configuration (macOS/Windows/Linux)
- `tests/native/code-signing.test.ts` — CodeSigning tests

**Architecture Notes:**
- **ECS Integration:** CodeSigning is build-time configuration, not runtime ECS system:
  - macOS: uses `codesign` CLI + `notarytool` for Apple Notary Service
  - Windows: uses NSIS installer with code signing via `signtool.exe`
  - Linux: signs AppImage/DEB packages with GPG signature
- **Build Integration:** CodeSigning configuration integrated into electron-builder or electron-packager:
  - `electron-builder.yml` contains signing configuration for each platform
  - CI/CD pipeline handles signing automatically (signing certs stored in secure vault)
- **Unity Analogue:** ≈ Unity's code signing settings for macOS app store submission.

**Subtasks:**
- [ ] Configure macOS codesign + notarytool (electron-builder config)
- [ ] Configure Windows NSIS installer with signtool.exe
- [ ] Configure Linux GPG signature for AppImage/DEB
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - macOS: app codesigned and notarized successfully
  - Windows: NSIS installer created with code signature
  - Linux: AppImage signed with GPG key
- **Sad paths:**
  - Code signing fails: build continues without signing, logs error
  - Missing signing cert: logs warning, skips signing

**Completion Criteria:** Code signing configured for all platforms. Builds produce properly signed packages.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Configure macOS codesign + notarytool (electron-builder config)
- [ ] Configure Windows NSIS installer with signtool.exe
- [ ] Configure Linux GPG signature for AppImage/DEB
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:57:02.943Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
