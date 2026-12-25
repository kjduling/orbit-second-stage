---
tags:
  - documentation
  - high
  - phase-10-polish
progress: 0
created: 2026-12-25T06:58:22.454Z
updated: 2026-12-25T07:10:12.619Z
---

# Audit licenses and attributions: MIT declaration vs GPL v2 origin

**Why:** RELEASE BLOCKER + KEVIN DECISION POINT. package.json declares MIT, but the original ORBIT (the game this rewrites — mechanics, sounds, mission data, reference visuals) is GPL v2, and the repo already carries GPL attribution notes (public/audio WAVs, texture ATTRIBUTION.md files). Either the declaration is wrong, or the scope needs carving (code MIT / assets + derived data GPL v2), or the whole project goes GPL v2. Echo cannot make this call — surface it with facts.

**What:**
- Inventory every third-party/derived asset in the repo: original WAVs, converted textures, GLB models, mission JSONs (derived from original .msn?), solar-system data, starfield csv, reference material
- Check each ATTRIBUTION.md and source license; note the original ORBIT license evidence
- Compare against package.json (MIT) and any LICENSE file; produce a compliance table: asset / origin / license / current treatment
- Present Kevin with the options (relicense project GPL v2, split code+assets, or replace derived assets) with a recommendation — decision recorded on this ticket before phase-11 ships

**Read first:** package.json, LICENSE (if any), public/**/ATTRIBUTION.md, data/ mission provenance, the original ORBIT source license.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Inventory every third-party/derived asset and its license evidence
- [ ] Build the compliance table (asset / origin / license / current treatment)
- [ ] Document the MIT-vs-GPL v2 conflict with options + recommendation for Kevin
- [ ] Record Kevin's decision on this ticket; apply the chosen treatment (relicense/carve/replace)

## Relations

- [blocks ship-v1-0-to-the-static-host-with-the-mission-checklist](ship-v1-0-to-the-static-host-with-the-mission-checklist.md)

## History

- type: created
  date: 2026-12-25T06:58:22.454Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
