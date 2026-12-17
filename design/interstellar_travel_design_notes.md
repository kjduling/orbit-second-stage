# Interstellar Travel Design Notes — Lessons from Elite: Dangerous

> Created: 2026-12-16 | Status: Design discussion parked for future revisit — **not** for Orbit Phase 1.x scope
> Context: Discussion between Kevin and Echo during Phase 1.3 (Sun mesh) planning. Second Stage will feature travel between star systems; this doc captures how Elite: Dangerous (FDL) solves the same class of problems and which techniques we can borrow.

---

## 1. The Problem

Second Stage wants **inter-system travel**: the player flies from star system to star system, with distances measured in light-years (1 ly ≈ 9.46 trillion km). Orbit itself never needs this — its solar system is one compressed neighborhood — but the engine and rendering architecture should not paint us into a corner later.

Two hard constraints make raw "realistic" distances impossible to render directly:

- **Float32 GPU precision.** Babylon.js positions live in JS numbers (float64), but every transform matrix uploaded to the GPU is float32 (~7 significant digits). Beyond ~10⁵–10⁶ world units, vertices visibly jitter/wobble. Light-year-scale coordinates blow past that immediately.
- **Memory & scene-graph size.** You can never have two star systems' worth of geometry, catalogs, and skyboxes resident at once — and you don't need to (see §2.3).

---

## 2. How Elite: Dangerous Handles It

E:D is the reference implementation for this problem space: ~400,000 star systems from the **real Hipparcos catalog**, traversed in three distinct modes.

### 2.1 Real Space — 1:1 distances + floating origin

Real space in E:D is genuinely 1:1 scale. The trick that makes it renderable is the classic **floating origin** pattern:

- The **simulation** stores absolute positions in double precision (JS numbers are fine for this — float64 handles light-year arithmetic with room to spare).
- **Rendering** happens relative to a local origin that *snaps to follow the player* whenever accumulated drift exceeds a threshold. Everything on screen is drawn near zero; the universe slides underneath you.
- The star backdrop is a **celestial sphere**: catalog stars rendered as points on an effectively-infinite sphere centered on the camera (no parallax), generated per-system from that system's star data.

### 2.2 Supercruise — real space, extreme time compression

**Correction to our initial guess:** supercruise is *not* compressed space in E:D. Distances stay real 1:1; what changes is the **speed regime** — ships cruise at hundreds to ~1400× c depending on FSD class. A 10 ly hop takes minutes-to-tens-of-minutes of real-time flight instead of eons.

The engineering consequence matters more than the lore: **fast travel = large `dt` integration**, which breaks naive per-frame collision detection (at 1000× c you tunnel clean through planets). Supercruise therefore needs **substepping or swept/continuous collision checks** along the movement segment, not point-in-sphere tests at the destination.

### 2.3 Jump Space ("witchspace") — zone streaming in a costume

Kevin's guess was ~90% right: jump space is a **zone-streaming transition wearing a cool costume**. The game unloads the current system's scene graph and streams in the destination system *while* the hyperspace tunnel effect plays — modern E:D has no loading screen at all; the destination system materializes around you as you exit the tunnel.

The key architectural insight: **two systems are never resident in memory at the same time.** Inter-system distance never has to exist as renderable geometry, because you only ever render *one* system's neighborhood. The "vast distances" problem dissolves — it's a data/catalog lookup plus a scene rebuild, masked by spectacle.

### 2.4 Deterministic seeded generation

E:D's planets are **procedurally generated from a deterministic seed derived from the system's catalog coordinates** — same seed, same system, for every player. Real systems keep their real names/positions; content within them is generated. This is how one game reconciles "real star data" with "400,000 explorable systems" without shipping 400,000 hand-authored ones.

---

## 3. The Three-Regime Model (worth stealing wholesale)

| Regime      | Distance        | Speed              | Rendering strategy                          |
| ----------- | --------------- | ------------------ | ------------------------------------------- |
| **Real**    | 1:1             | Sub-light          | Floating origin + LOD ladder (§4.3)         |
| **Cruise**  | 1:1 (unchanged) | High × c           | Same scene, big-`dt` integration + swept collision |
| **Jump**    | N/A (lookup)    | Instant / scripted | Zone streaming; effect masks scene rebuild  |

Orbit's own `realdistances` flag (original C source: `~/Dev/orbit/src/planet.c:373-636`, gated by `FLAG_REALDISTANCES` in `client.c:952`, default off) is a **proto-version of regime switching** — the original game was already thinking in these terms, just with one boolean instead of three modes. Phase 1.3's `SolarScale` module (`real` + `compressed` distance tables) is literally the first regime-table commit of this lineage.

---

## 4. What We Already Own vs. What Second Stage Would Add

### 4.1 Already built (Orbit phases) ✅

- **Celestial-sphere skybox** — Phase 1.2's `src/planets/Starfield.ts` *is* the E:D star-backdrop pattern: camera-following shell, index-buffer culling, magnitude→brightness mapping. Generalizes to interstellar travel by swapping the per-system catalog; shell mechanics stay identical.
- **Real star data + bundling pipeline** — Tycho-2 subset (~71.6K stars, real sky positions out to a few hundred ly) is already committed and parsed at startup. Second Stage's "real or fictional systems?" story decision maps onto E:D's approach: real catalog coordinates → deterministic hash → procedural content. Real where the story wants it, invented where it doesn't, seamlessly mixed.
- **Distance-based LOD** — Orbit's GDD (§6.2) already specced the ladder: textured spheres < 200² r², 2px points < 5000², 1px points < 50000². Phase 3.2 (`PlanetRenderer`) will implement it for the solar system; the same ladder extends to interstellar range.
- **Regime tables** — `SolarScale`'s real/compressed distance columns (Phase 1.3) are the seed of the regime model.

### 4.2 Genuinely new pieces Second Stage needs 🆕

1. **Floating origin** — doubles for simulation state, re-based rendering around the player, origin snap at a drift threshold. *The* non-negotiable for light-year scales in any float32 renderer (Babylon included). Touches every transform consumer: meshes, lights, particle systems, label projection.
2. **Zone streaming ("witch space")** — one system resident at a time; `unloadSystem()` → swap catalog/seed → `loadSystem()` during the jump effect. Given the ECS-ish engine package (`packages/engine`), this is mostly a lifecycle discipline plus a content-pipeline contract (what constitutes "a system": star catalog entry, planet seeds, skybox, local light).
3. **Swept collision for cruise mode** — segment-vs-sphere tests along the travel path instead of per-frame point tests; or fixed-substep integration with a cap on distance-per-step near bodies.

### 4.3 Rendering ladder at interstellar range (sketch)

```
< 200 units      textured sphere (high detail)      ← Orbit GDD §6.2, Phase 3.2
< 5,000 units    colored point sprite               ← Orbit GDD §6.2
< 50,000 units   1px point                          ← Orbit GDD §6.2
system-local     planet as point-of-light + label   ← E:D long-range view
beyond system    NOTHING renders — jump/lookup only ← E:D zone model (§2.3)
```

The last row is the punchline: **you never render inter-system distance at all.** The moment the player commits to a jump, the problem stops being a rendering problem and becomes a streaming problem.

---

## 5. Open Questions for Second Stage (revisit later)

- **Story-driven catalog mix:** which systems are real (Hipparcos/Tycho-2 coordinates), which are fictional, and how the transition is narratively masked? E:D keeps real positions and generates content; we may want fully authored systems for story beats.
- **Seed strategy:** hash of catalog coordinates (E:D-style, reproducible across players/multiplayer) vs. per-mission authored seeds. Multiplayer implications: all clients must derive identical systems from the same seed + version.
- **Floating origin threshold & precision budget:** where does the snap happen (1 km? 100 km?), and does the engine package's `GameObject`/`TransformNode` layer need a re-basing hook?
- **Babylon specifics:** no native logarithmic depth buffer in Babylon core (three.js has one); floating origin is our log-z substitute. Worth a spike to confirm jitter behavior at candidate scales under Babylon 9 + WebGPU.
- **Jump effect budget:** the streaming window is however long the tunnel/corridor effect takes — needs a perf spike (unload/reload cost vs. effect duration) before committing to seamless-vs-loading-screen.

---

## 6. Source Notes

- E:D mechanics as of Frontier's *Elite: Dangerous* / *Horizons*; ~400K systems from Hipparcos; deterministic procedural generation seeded by system coordinates. (From general knowledge — verify against current FDL docs if this doc graduates into a real spike.)
- Orbit original C source references: `~/Dev/orbit/src/orbit.h:911-912` (`KM_TO_UNITS1/2`), `planet.c:362-636` (real/compressed distance tables, `realdistances` flag), `client.c:952` (`FLAG_REALDISTANCES`).
- Related in-repo docs: `design/Orbit.md` §6.2 (LOD table), `design/gap_analysis.md`, Phase 1.3 plan (`implementation_plan.md`, root) for the `SolarScale` regime tables.