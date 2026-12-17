---
progress: 0
tags:
  - 'type:spike'
  - 'area:architecture'
  - 'priority:low'
  - 'stage:second-stage'
assigned: Echo
created: 2026-12-16T22:48:55.079Z
updated: 2026-12-17T19:41:18.100Z
---

# Spike: Interstellar travel architecture for Second Stage (floating origin, zone streaming, seeded systems)

**Scope:** Future-facing design spike for Orbit: **Second Stage** inter-system travel. NOT for Orbit Phase 1.x — do not start until Second Stage planning begins.

**Why:** Second Stage will let players travel between star systems (light-year scales). Raw realistic distances break float32 GPU rendering (~10⁵–10⁶ unit jitter) and two systems can never be resident at once. Elite: Dangerous solves this class of problem with three techniques worth borrowing.

**Full design discussion parked in:** `design/interstellar_travel_design_notes.md` (created 2026-12-16) — read it first; it contains the regime model, rendering ladder, and open questions.

**Summary of techniques to evaluate:**
- **Floating origin** — float64 simulation coordinates, rendering re-based around a player-snapped origin (Babylon matrices are float32; no native log-depth buffer in Babylon core).
- **Zone streaming ("witch space")** — one system resident at a time; unload → swap catalog/seed → load during the jump effect; inter-system distance is never rendered.
- **Deterministic seeded generation** — hash of (real or fictional) catalog coordinates → reproducible procedural systems, E:D/Hipparcos-style; supports the story decision of mixing real and invented systems.
- **Swept/substepped collision for cruise mode** — large-dt integration must not tunnel through planets.

**What we already own:** celestial-sphere skybox (`src/planets/Starfield.ts`, Phase 1.2), Tycho-2 real-star pipeline, LOD ladder (GDD §6.2 / Phase 3.2), regime distance tables (`SolarScale`, Phase 1.3 — lineage of Orbit's original `realdistances` flag).

**Acceptance criteria:**
- [ ] Spike produces written findings (precision budget, streaming cost, seed strategy recommendation) appended to the design notes doc or a follow-up ADR
- [ ] No production code changes required — investigation only; implementation tickets get filed from the findings
- [ ] Design notes doc §5 open questions each answered or explicitly deferred with rationale

**References:**
- `design/interstellar_travel_design_notes.md` (primary)
- `design/Orbit.md` §6.2 (LOD ladder)
- Original C source: `~/Dev/orbit/src/planet.c:362-636`, `orbit.h:911-912` (`realdistances` proto-regime-switching)

## Sub-tasks

- [ ] Read design/interstellar_travel_design_notes.md and validate E:D claims against current Frontier docs
- [ ] Precision spike: Babylon 9 + WebGPU jitter vs. world-unit scale; pick floating-origin snap threshold
- [ ] Prototype zone streaming: unload/load one system behind a masked transition; measure cost
- [ ] Seed-strategy decision doc: catalog-coordinate hash vs. authored mission seeds
- [ ] Swept-collision design for cruise-mode large-dt integration

## History

- type: created
  date: 2026-12-16T22:48:55.079Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-17T19:41:18.037Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
