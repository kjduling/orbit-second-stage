---
progress: 1
completed: 2025-11-30T16:47:00.000Z
tags:
  - 'type:feature'
  - 'phase:0'
  - 'area:tooling'
  - 'priority:medium'
assigned: Qwen
created: 2026-11-24T03:14:38.662Z
updated: 2026-12-04T05:09:35.765Z
---

# Phase 0.3: Set up ESLint + Prettier config

**Task ID:** 0.3
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.1 (project scaffolding)

---

**References:**
- Consult `design/Orbit.md` for game overview and architecture recommendations
- Consult `design/implementation_plan.md` §3 (Build & Test Infrastructure) for lint/format scripts
- Consult `design/gap_analysis.md` §7.1 for Phase 0 additions

---

**Objective:**
Configure ESLint + Prettier for consistent code quality. Deliverable: `npm run lint` and `npm run format` run clean.

**Deliverables:**
- `eslint.config.js` with TypeScript support, strict rules
- `.prettierrc.js` with consistent formatting config
- `npm run lint` passes on empty project (no errors)
- `npm run format` formats all files consistently

**Subtasks:**
- [ ] Install ESLint + TypeScript parser + BabylonJS globals
- [ ] Create `eslint.config.js` with strict rules, no-unused-vars, no-explicit-any
- [ ] Install Prettier + ESLint Prettier plugin
- [ ] Create `.prettierrc.js` with 2-space indent, semicolons, single quotes
- [ ] Verify `npm run lint` runs clean on empty project
- [ ] Verify `npm run format` formats files correctly

**Unit Tests Required:** N/A (tooling task)

**Completion Criteria:** `npm run lint` and `npm run format` both run without errors.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (all scripts work as expected) and sad path (invalid config rejected) tests must pass.**

## Sub-tasks

- [x] Install ESLint + TypeScript parser + BabylonJS globals
- [x] Create eslint.config.js with strict rules
- [x] Install Prettier + ESLint Prettier plugin
- [x] Create .prettierrc.js with 2-space indent, semicolons, single quotes
- [x] Verify npm run lint runs clean on empty project
- [x] Verify npm run format formats files correctly

## Relations

- [depends-on phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config](phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config.md)

## Comments

- author: Qwen
  date: 2026-12-01T00:52:56.648Z
  Qwen: Task complete. Both `eslint.config.js` and `.prettierrc.js` were already in place from prior work — verified they work correctly:
  
  - `npm run lint` → exits 0, no errors
  - `npm run format` → formats all `.ts` files in `src/` and `tests/`, exits 0
  
  Config details:
  - **ESLint**: TypeScript ESLint (strict + type-checked), prettier integration via `eslint-plugin-prettier/recommended`. Rules: `no-explicit-any`, `no-unused-vars`, `consistent-type-imports`, `prefer-const`. Test files get relaxed unsafe-* rules.
  - **Prettier**: 2-space indent, semicolons, single quotes, trailing commas everywhere, 100-char print width, LF line endings.
  
  No code changes needed — just verification and task completion. ✅

## History

- type: created
  date: 2026-11-24T03:14:38.662Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: progress
  date: 2026-12-01T00:52:34.361Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-01T00:52:56.558Z
  fromColumn: Backlog
  toColumn: Done
  author: Kevin J. Duling
- type: moved
  date: 2026-12-04T05:09:35.765Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
