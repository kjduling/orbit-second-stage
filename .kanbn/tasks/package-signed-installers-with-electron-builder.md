---
tags:
  - feature
  - high
  - phase-12-electron-release
progress: 0
created: 2026-12-25T07:10:12.192Z
updated: 2026-12-25T07:10:13.149Z
---

# Package signed installers with electron-builder

**Why:** implementation_plan.md Phase 2 — v1.x ships as an installable binary. electron-builder is already a dependency with config in package.json; this ticket makes the packaging real, including the asarUnpack needs (steamworks.js is a native addon — it cannot live inside the asar archive).

**What:**
- Complete the electron-builder config: appId, icons, targets (dmg + nsis at minimum for macOS/Windows), productName
- asarUnpack entries for steamworks.js and any other native modules; verify the unpacked addon loads at runtime
- Code signing: document the current state (unsigned dev builds vs signed distribution) and what Kevin needs to provide (certificates/notarization) — do not block the ticket on certificates; produce unsigned artifacts + the signing runbook
- Installers launch AND play a mission on a clean machine (no dev tools, no node)

**Read first:** package.json electron-builder config; implementation_plan.md Phase 2; SAVE project packaging lessons if any.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Complete electron-builder config (appId, icons, targets, productName)
- [ ] Add asarUnpack for steamworks.js + native modules; verify runtime load
- [ ] Produce unsigned installers + write the signing/notarization runbook for Kevin
- [ ] Clean-machine verification: installer launches and plays a mission without dev tooling

## Relations

- [depends-on load-assets-through-a-custom-protocol-in-the-electron-build](load-assets-through-a-custom-protocol-in-the-electron-build.md)
- [blocks smoke-electron-parity-with-the-steam-absent-fallback](smoke-electron-parity-with-the-steam-absent-fallback.md)

## History

- type: created
  date: 2026-12-25T07:10:12.192Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
