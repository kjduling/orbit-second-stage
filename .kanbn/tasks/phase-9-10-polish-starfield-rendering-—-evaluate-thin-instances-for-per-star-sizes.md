---
tags:
  - 'type:feature'
  - 'phase:9'
  - 'area:scene'
  - 'priority:low'
progress: 0
created: 2026-12-15T19:51:55.626Z
---

# Phase 9.10: Polish starfield rendering — evaluate thin instances for per-star sizes

**Task ID:** 9.10 (expands the row in `design/implementation_plan.md` line 1759)
**Phase:** 9 — Save System & Polish
**Dependencies:** Phase 1.2 (Starfield implementation)
**Type:** Feature | **Priority:** Low

---

**Context:**
Phase 1.2 delivers the starfield as GL points (`pointsCloud` StandardMaterial, vertex colors, one mesh, one draw call) with depth sorting (brightest last) and behind-camera culling — covering the original 9.10 scope of "depth sorting, brightness mapping". The known limitation carried forward: **uniform `pointSize`** — every star renders at the same pixel size; brightness is encoded in color only.

**Objective:**
Explicitly evaluate **thin instances** (Kevin, 2026-12-15) as the upgrade path from GL points to glow-sprite quads, and implement per-star sizes if the evaluation favors it.

**Evaluation criteria (record decision in a ticket comment before implementing):**
- Thin-instance quads: one quad mesh + `thinInstanceSetBuffer` for per-instance matrices, colors, and sizes → true per-star size control, but 4× vertex cost (286K vs 71K vertices) and culling shifts from cheap index-buffer range swaps to rebuilding/partial-updating instance buffers.
- Alternative: custom shader on the existing points mesh (`gl_PointSize` per-vertex attribute) → keeps the simple culling model, but WebGL point-size support/limits vary by driver.
- Decide on visual payoff (glow sprites vs square points), perf headroom at dense mode, and culling complexity.

**Acceptance tests:**
- [ ] Decision comment recorded (thin instances vs custom-shader points vs status quo) with rationale
- [ ] If thin instances adopted: per-star sizes visible in dense mode; behind-camera culling still works; `IStarfield` interface unchanged (create/setDensity/updateCamera)
- [ ] If custom shader adopted: same acceptance bar
- [ ] Dense-mode performance verified at 60fps target on integrated GPU
- [ ] Tests updated/added per chosen path, ≥90% coverage maintained

**Optional stretch items (same ticket or split off):**
- Real stellar colors from B–V index (generator script would need to also emit BTmag)
- Star twinkle / glow-sprite texture polish

**References:**
- `implementation_plan.md` §10 (thin-instances-considered note, 2026-12-15)
- `design/implementation_plan.md` Phase 9 table, task 9.10
- `src/planets/Starfield.ts`, `scripts/generate-star-catalog.mjs` (post-Phase-1.2)

## Sub-tasks

- [ ] Record thin-instance vs custom-shader-points decision with rationale (ticket comment)
- [ ] Implement per-star sizes via chosen path (thinInstanceSetBuffer quads or gl_PointSize attribute)
- [ ] Preserve behind-camera culling + brightest-last ordering under the new rendering path
- [ ] Verify dense-mode 60fps performance on integrated GPU
- [ ] Update tests, maintain ≥90% coverage on src/planets/**

## Relations

- [depends-on phase-1-2-implement-starfield-65-k-stars-two-density-levels](phase-1-2-implement-starfield-65-k-stars-two-density-levels.md)

## Comments

- author: Echo
  date: 2026-12-16T02:21:53.664Z
  Kevin's visual gate feedback on Phase 1.2 (2026-12-15, npm run dev): "I see stars but they're all very tiny and faint. We'll have to do better when we get to 9.10." Concrete starting points for this ticket: current rendering uses uniform StandardMaterial pointSize = 2 (STARFIELD_CONSTANTS.pointSize in src/planets/Starfield.ts) and a 0.2 brightness floor with white→reddish vertex colors. Candidate knobs, cheapest first: (1) bump pointSize / raise the brightness floor — one-constant tuning; (2) custom-shader gl_PointSize per-vertex attribute — keeps the simple index-buffer culling; (3) thin-instance glow-sprite quads — per-star size + glow texture, 4x vertex cost, culling needs instance-buffer rework. The evaluation criteria and acceptance tests in this ticket's description still apply.

## History

- type: created
  date: 2026-12-15T19:51:55.626Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
