# ORBIT — Complete Game Specification ("The Bible")

> A faithful, exhaustive record of the original ORBIT space combat simulator (v1.01, 1999,
> Steve Belczyk, GPL v2), extracted line-by-line from the C source at `~/Dev/orbit`.
> This document is the single source of truth for the BabylonJS/TypeScript rewrite.
> Where the original has a bug or quirk, it is documented explicitly in §25 — preserve or
> fix deliberately, never accidentally.

---

## Table of Contents

1. [Game Overview & History](#1-game-overview--history)
2. [Core Loop, States & Frame Order](#2-core-loop-states--frame-order)
3. [Units, Scales & Global Constants](#3-units-scales--global-constants)
4. [The Player Ship & Flight Models](#4-the-player-ship--flight-models)
5. [Controls (Keyboard, Mouse, Joystick)](#5-controls)
6. [Targets (NPC Spacecraft) & AI Strategies](#6-targets--ai-strategies)
7. [Weapons](#7-weapons)
8. [Missiles, Firing & Collision Detection](#8-missiles-firing--collision-detection)
9. [Shields, Damage & Death](#9-shields-damage--death)
10. [Explosions & Dynamic Lights](#10-explosions--dynamic-lights)
11. [The Solar System: Planets & Moons](#11-the-solar-system-planets--moons)
12. [Planetary Rings](#12-planetary-rings)
13. [Starfield](#13-starfield)
14. [Gravity](#14-gravity)
15. [Target Locking](#15-target-locking)
16. [Waypoints](#16-waypoints)
17. [HUD — Complete Breakdown](#17-hud--complete-breakdown)
18. [Console & Center-Screen Messages](#18-console--center-screen-messages)
19. [Models: `.tri` & AC3D Formats](#19-models-tri--ac3d-formats)
20. [Mission File Format — Complete Grammar](#20-mission-file-format--complete-grammar)
21. [Event System — Complete Reference](#21-event-system--complete-reference)
22. [Sound](#22-sound)
23. [Preferences, Saves, Screenshots & Logging](#23-preferences-saves-screenshots--logging)
24. [Network Play (for future multiplayer)](#24-network-play)
25. [Known Bugs, Quirks & Dead Code](#25-known-bugs-quirks--dead-code)
26. [Content Inventory](#26-content-inventory)

---

## 1. Game Overview & History

**ORBIT** is a freeware 3D space combat simulator written in 1999 by Steve Belczyk
(`orbit@genesis.nred.ma.us`), released under the GNU GPL v2. Version of record: **1.01**.

- Setting: **our own Solar System** (Sol + 8 planets + 15 moons + 2 joke bodies), not a
  fictional star system.
- Genre: first-person space flight combat — think Wing Commander / X-Wing / Freespace,
  but with a **Newtonian default flight model** and NASA-derived planet textures.
- Rendering: immediate-mode OpenGL via GLUT; fixed-function lighting; display lists
  everywhere. Original screen: 640×480.
- The player is addressed in-game as "**Sparky**" (default player name).
- Premise (from the official docs): *"You're the hottest space fighter pilot this side of
  Andromeda. An evil alien race threatens mankind's freedom… you're needed to defend our
  very own solar system. Go get 'em Sparky!"*
- v1.01 highlights: TCP/IP multiplayer (up to 16 clients), direct AC3D model support,
  moving planetary orbits, time compression.
- Ships modeled in AC3D; star data from Raul Alonso's `ssystem` program; planet textures
  from NASA/JPL map sources, stored as 256×256 raw PPM (P6) files.
- Ships "crash" into planets (terminology used throughout the source: hitting a planet is
  "**cratering**").
- Single-player missions are text files (`.msn`) with a tiny scripting language
  (cursor + events) — see §20/§21.

**Performance context (original):** 30 fps on a Pentium 133/Voodoo, 90 fps on a
Pentium II/450. Frame budget is generous by modern standards — prioritize fidelity.

---

## 2. Core Loop, States & Frame Order

### 2.1 Game state machine

```txt
STATE_INIT (1)      — first DrawScene call builds the universe (CreateUniverse)
STATE_NORMAL (2)    — normal play
STATE_DEAD1 (3)     — "dying" timer counting down (dead_timer); input ignored
STATE_DEAD2 (4)     — waiting for any key/fire to respawn
STATE_LOADGAME (5)  — paused; number keys 0..nsaves-1 pick a save to load
STATE_GETTEXT (6)   — declared but never used in source (dead enum value)
```

Single-player never actually enters DEAD1/DEAD2 (death restarts the mission immediately —
see §25), but the states and their input handling exist and should be ported for parity.

### 2.2 Per-frame order (DrawScene)

Exactly this order, every frame:

1. If `STATE_INIT`: `CreateUniverse()` → `STATE_NORMAL`
2. `DeltaTime()` — compute `deltaT` (clamped to `MAXDELTAT = 0.1 s`; zero while paused),
   accumulate `absT`
3. `DoNetwork()` *(multiplayer; no-op in single-player)*
4. `Keyboard()` — read key states, dispatch all toggles/commands
5. `JoyStick()` — if joystick available and not paused
6. `DoMouse()` — if mouse control on and not paused
7. `MovePlanets()` — only if orbital motion enabled (`orbit` flag)
8. `UpdatePlayer()` — movement, shields regen, weapon idle, death timer
9. `MoveTargets()` — AI thinking + movement for every live target
10. `MoveMissiles()` — missile motion, expiry, collision checks
11. `DoEvents()` — evaluate mission event triggers
12. Render: optional screen flash (see §25), clear, starfield, lights, world
    (planets → junk → missiles → targets → booms → rings → names), then `Hud()` 2-D overlay

FPS is recomputed every 50 frames (`fps = 50 / elapsed`).

### 2.3 Timing

- `deltaT`: seconds since previous frame, clamped to 0.1 s max (tunneling protection).
  Frozen at 0 while paused.
- `absT`: absolute accumulated game time (never resets except program start). Used for
  planet self-rotation phase, missile/junk spin, boom rotation randomization.
- Pause: `p` key (with message) or Ctrl-P (silent). While paused, inputs that unpause are
  accepted (any key unpauses, with special handling for the load-game menu).

---

## 3. Units, Scales & Global Constants

### 3.1 Unit system (critical — every formula depends on these)

| Constant       | Value              | Meaning                                                                                                                                                                                                                                                                    |
| -------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `KM_TO_UNITS1` | `6000.0`           | Planet/object *radii*: km ÷ 6000 = world units                                                                                                                                                                                                                             |
| `KM_TO_UNITS2` | `6000/1e6 = 0.006` | Orbital *distances*: million-km ÷ 0.006… i.e. dist_mkm ÷ 0.006 (distances are entered in millions of km and divided by 0.006 → 1 unit = 0.006 Mm = 6 km of orbit distance). Note: mission-file distances and planet distances use *different* divisors — preserve exactly. |
| Display        | km                 | HUD multiplies world units × `KM_TO_UNITS1` to show km                                                                                                                                                                                                                     |
| Missile speeds | km/s ÷ 6000        | e.g. Laser 4000 kps → 0.6667 u/s                                                                                                                                                                                                                                           |

**Positional convention:** all geometry is rendered *relative to the player*
(`object.pos − player.pos`), i.e. the player is always at the origin of the modelview.
The starfield is drawn with `w = 0.001` (infinite distance).

### 3.2 Flight constants

| Constant               | Value                              | Meaning                                                    |
| ---------------------- | ---------------------------------- | ---------------------------------------------------------- |
| `THETA`                | `1.6` rad/s                        | Ship rotation rate at full deflection                      |
| `DELTAV`               | `0.2` u/s²                         | Velocity change per second at full throttle (thrust accel) |
| `WARP_COEFF`           | `0.2`                              | Coefficient of current speed added to accel under warp     |
| `MAX_THROTTLE`         | `10000/6000 ≈ 1.6667`              | Arcade-mode speed limit (kps/6000)                         |
| `MAX_WARP_THROTTLE`    | `1e6/6000 ≈ 166.67`                | Arcade warp speed limit                                    |
| `fov`                  | 90° (adjustable 5–180, ±5 per key) | Perspective FOV                                            |
| `clipnear` / `clipfar` | `0.01` / `100000`                  | Clipping planes (adjustable ×0.75/×1.25)                   |
| Screen                 | 640×480 default                    |                                                            |

### 3.3 Gameplay constants

| Constant            | Value  | Meaning                                                               |
| ------------------- | ------ | --------------------------------------------------------------------- |
| `NMSLS`             | 32     | Simultaneous missiles                                                 |
| `MSL_EXPIRE`        | 5.0 s  | *(defined but superseded — actual expiry is per-weapon `expire`, §7)* |
| `MSL_IDLE`          | 0.2 s  | *(defined; actual is per-weapon `idle`)*                              |
| `TARGET_MSL_IDLE`   | 2.0 s  | *(defined; spare-weapon idle is 2.0)*                                 |
| `MSL_MIN_AGE`       | 0.1 s  | *(defined but not enforced in MoveMissiles)*                          |
| `MSL_VEL`           | 0.5    | *(defined but unused; speed comes from weapon table)*                 |
| `NBOOMS`            | 32     | Simultaneous explosions                                               |
| `BOOM_TIME`         | 1.0 s  | Explosion lifetime                                                    |
| `SHIELD_REGEN`      | 5.0 /s | Player shield regeneration rate (default target regen also 5.0)       |
| `NTARGETS`          | 32     | Simultaneous targets                                                  |
| `NMODELS`           | 32     | Loaded model slots                                                    |
| `NPLANETS`          | 34     | Planet slots                                                          |
| `NWAYPOINTS`        | 32     | Waypoints per mission                                                 |
| `NEVENTS`           | 32     | Simultaneous mission events                                           |
| `ACTIONS_PER_EVENT` | 64     | Actions per event                                                     |
| `NWEAPONS`          | 10     | Weapon slots (4 player + 6 spare)                                     |
| `NPLAYER_WEAPONS`   | 4      | Cycle range for player weapon keys                                    |
| `NRINGS`            | 4      | Planetary rings                                                       |
| `NSTARS`            | 2000   | Star database size                                                    |
| `NSAVES`            | 10     | Save slots                                                            |
| `CONSLINES`         | 10     | Console lines                                                         |
| `CONSAGE`           | 3.0 s  | Console line lifetime                                                 |
| `CONSHEIGHT`        | 10 px  | Line height                                                           |
| `MSG_MAXAGE`        | 30 s   | Center message lifetime                                               |
| `DEAD_TIME`         | 5.0    | *(defined; dead_timer never set from it — dead code, §25)*            |

### 3.4 Distance thresholds (squared world units)

| Constant        | km             | units (÷6000)   | Usage                                               |
| --------------- | -------------- | --------------- | --------------------------------------------------- |
| `TARGDIST`      | 20 m? (0.02 u) | 0.02            | Missile↔player hit radius (squared compare: 0.0004) |
| `MINFIREDIST`   | 1              | 1/6000          | *(defined, unused)*                                 |
| `MAXFIREDIST`   | 3000           | 0.5             | *(defined, unused)*                                 |
| `TARG_MAXRANGE` | 50000          | ≈8.3333         | Target draw/AI/radar/lock culling ("max range")     |
| Gravity cutoff  | 200            | 200             | Planets beyond 200 u exert no gravity               |
| `RMIN`          | 2.0            | 2.0             | Min gravity distance (prevents singularity)         |
| Ring cull       | —              | `range2 > 200²` | Rings not drawn beyond this                         |

Planet render LOD (based on `range2 = (dist/radius)²`, distance-normalized):

| `range2` | Rendering                                             |
| -------- | ----------------------------------------------------- |
| < 5²     | High-detail sphere (stacks2=12, slices2=24), textured |
| < 25²    | Mid-detail (6×13), textured                           |
| < 200²   | Low-detail (3×7), textured                            |
| < 5000²  | Single point, size 2 px, planet average color         |
| < 50000² | Single point, size 1 px                               |
| beyond   | Not drawn                                             |

Planet self-rotation: one full turn per **120 seconds** of `absT`
(`θ = 360 · fmod(absT,120)/120`), applied around Z, only when `range2 < 200²`.
Obliquity applied around X (moons also inherit their primary's obliquity).

---

## 4. The Player Ship & Flight Models

### 4.1 Player state (the `player` struct)

- Identity: `name` (default `"Sparky"`), `model` (default `"light2.tri"` — multiplayer ship appearance).
- Orientation: three orthonormal vectors — `view` (forward), `up`, `right`
  (`right = up × view`, normalized). **No quaternion/matrix; orientation is fully
  vector-based.** All rotations use `RotateAbout(v, axis, theta)` (Rodrigues rotation).
- Motion intent flags (0..1 each): `move_forward`, `move_backward`, `move_up`,
  `move_down`, `move_left`, `move_right`, `move_pitchleft`, `move_pitchright`.
- Physics: `vel[3]`, plus `throttle` (arcade mode only).
- Status: `score` (int), `shields`, `maxshields` (both default **100.0**),
  `weapon` (0..3), `msl_idle` (seconds since last shot), `waypoint` (index or −1),
  `dead_timer`, `still` (orientation-changing flag for network position reports),
  `viewlock` (auto-aim orientation lock), `flightmodel`.
- Start: positioned at `planet[3] (Earth).pos − 2.0×radius` on X, view `+X`, up `+Z`.

### 4.2 Rotation (per frame, both flight models)

Each move flag contributes rotation of `THETA · deltaT · flag` radians:

| Flag              | Axis    | Sign | Effect                  |
| ----------------- | ------- | ---- | ----------------------- |
| `move_left`       | `up`    | −θ   | Yaw left (view rotates) |
| `move_right`      | `up`    | +θ   | Yaw right               |
| `move_up`         | `right` | +θ   | Pitch up                |
| `move_down`       | `right` | −θ   | Pitch down              |
| `move_pitchleft`  | `view`  | +θ   | Roll left (up rotates)  |
| `move_pitchright` | `view`  | −θ   | Roll right              |

After yaw: recompute `right = up × view`. After pitch: recompute `up = view × right`.
After roll: recompute `right = up × view`. All vectors normalized each step.

### 4.3 Flight model A — Newtonian (default)

- Thrust accumulates velocity: `vel += view · move_forward · DELTAV · deltaT`
  (keyboard deflection is 0.75, mouse/joystick scaled 0..1).
- Backward thrust subtracts symmetrically.
- No drag: velocity persists. `vel = vel + deltav` every frame; `pos += vel·deltaT`.
- **Warp** (hold Shift, i.e. keys `A`/`Z` uppercase): two variants:
  - Single-player "**superwarp**": `Δv = view · 100 · move_forward · DELTAV · deltaT` (×100).
  - Networked (client/server): `Δv = view · deltaT · (move_forward·DELTAV + WARP_COEFF·|vel|)`
    — accel proportional to current speed.
- Gravity applies (§14) only in Newtonian mode.
- Full stop (Space) zeroes velocity if `fullstop` enabled (default on).

### 4.4 Flight model B — Arcade

- `throttle` scalar; velocity is always `vel = view · throttle` (no inertia).
- Forward: `throttle += move_forward · DELTAV · deltaT` (×10 under warp) up to
  `MAX_THROTTLE`; beyond `MAX_THROTTLE`, increase is ×100 (warp range) up to
  `MAX_WARP_THROTTLE`. Backward symmetric, clamped at 0.
- Toggle with `f` key ("NEWTONIAN/ARCADE flight model" console message).

### 4.5 View lock (`v` key)

When `viewlock` is on, every frame the player's `view` is re-aimed at the locked object
(enemy/friendly target position or planet position), `up = view × (1,0,0)` normalized,
`right = up × view`. Manual rotation still runs but is overridden.

### 4.6 Crashing (cratering)

If the player's position is inside a planet (`InsidePlanet`, sphere test against
`radius²`, hidden planets skipped) and player is `vulnerable`:

- Explosion at `planet.pos + (player.pos − planet.pos)·1.05` (just above surface), size 1.0.
- **Single-player: the whole mission restarts** (`InitPlayer()` + `ReadMission(mission.fn)`
  — full reset, score zeroed) with message `You hit %s and died!\\Restarting mission.`
- Gravity is switched off on death-reset.
- Network: server broadcasts `CRAT` + kill (see §24).

### 4.7 `still` flag

Tracks whether orientation changed this frame; on transition still↔moving, clients send
an urgent position report (network only; harmless to port).

---

## 5. Controls

### 5.1 Keyboard — complete map

Key state uses two bits per key: bit 7 = currently down, bit 0 = "pressed since last
poll" (edge-triggered via `1 & KeyState(k)`). Held keys (`KeyState(k)` raw) drive flight;
edge keys fire one-shot commands.

**Flight (held):**

| Input                    | Action                                                                 |
| ------------------------ | ---------------------------------------------------------------------- |
| Arrow Left/Right/Up/Down | Yaw left/right, pitch up/down (deflection 1.0)                         |
| `a`                      | Thrust forward (0.75)                                                  |
| `z`                      | Thrust backward (0.75)                                                 |
| `A` (Shift+a)            | Warp forward                                                           |
| `Z` (Shift+z)            | Warp backward                                                          |
| Insert                   | Roll left (pitchleft)                                                  |
| Delete (key 127)         | Roll right (pitchright)                                                |
| Mouse motion             | Analog yaw/pitch (0.1 × pixel delta; invertible via `flipx`/`flipy`)   |
| Mouse drag (button held) | Also fires weapon                                                      |
| Joystick                 | See §5.3                                                               |
| `Tab`                    | Fire weapon (held; also auto-fire on mouse-move and joystick button 1) |

**Combat/targeting (edge):**

| Key       | Action                                                             |
| --------- | ------------------------------------------------------------------ |
| `Space`   | Full stop (zero velocity + throttle) if `fullstop`                 |
| `w` / `W` | Next/previous player weapon (cycle mod 4)                          |
| `1`–`4`   | Select weapon 0–3                                                  |
| `u`       | Lock nearest target (of current lock type)                         |
| `y` / `Y` | Lock next / previous target                                        |
| `l`       | Cycle lock type: ENEMIES → FRIENDLIES → PLANETS (re-locks nearest) |
| `v`       | Toggle view lock (auto-aim orientation)                            |
| `[` / `]` | Previous / next waypoint                                           |
| `b`       | Re-display mission briefing                                        |

**Display/toggles (edge):**

| Key       | Action                                   |
| --------- | ---------------------------------------- |
| `h`       | Toggle HUD                               |
| `s`       | Cycle starfield: sparse → dense → off    |
| `n`       | Toggle object/planet names               |
| `x`       | Toggle planet textures                   |
| `r`       | Toggle rings                             |
| `o`       | Toggle orbit lines                       |
| `O`       | Toggle planetary orbital motion          |
| `j`       | Toggle space junk (motion-cue particles) |
| `F`       | Toggle FPS/bandwidth readout             |
| `M`       | Toggle mouse flight control              |
| `>` / `<` | FOV +5 / −5 (5..180)                     |
| `{` / `}` | Near clip ×0.75 / ×1.25                  |
| `(` / `)` | Far clip ×0.75 / ×1.25                   |
| `m`       | Toggle center message visibility         |
| `c`       | Clear console lines                      |

**Game/system (edge):**

| Key         | Action                                                  |
| ----------- | ------------------------------------------------------- |
| `g`         | Toggle gravity (single-player only)                     |
| `e`         | Toggle sound                                            |
| `i`         | Toggle invulnerability (single-player only)             |
| `f`         | Toggle flight model                                     |
| `p`         | Pause ("Paused" message); Ctrl-P pause silently         |
| `k` / `K`   | Time compression ×2 / ÷2                                |
| `T`         | Toggle joystick throttle                                |
| `P` (Shift) | Screenshot                                              |
| `t`         | Chat: "Say: " prompt (network)                          |
| `L`         | Load game menu (single-player)                          |
| Ctrl-L      | Load mission: prompt                                    |
| Ctrl-N      | Set player name prompt (spaces → underscores)           |
| Ctrl-D      | Drop client (server only)                               |
| `S`         | Become server / shut down server                        |
| `C`         | Connect to server / shut down client                    |
| `U` or F1   | Show clients list                                       |
| `Esc` / `q` | Quit **with** saving prefs; `Q` quit **without** saving |

While text-entry is active (`t`, `Ctrl-N`, `Ctrl-L`, etc.): Backspace edits, Esc cancels,
Enter submits; flight keys are inert. Text buffer is 128 chars.

### 5.2 Mouse flight

- Cursor hidden and warped to screen center every frame; movement deltas map to
  yaw/pitch at `0.1 × pixels` deflection. X/Y inversion options exist.
- Mouse button drag calls `PlayerFires()` on every motion callback (i.e., dragging fires
  subject to weapon idle).

### 5.3 Joystick (Windows-only in original; Linux/other = none)

- Axes normalized to [−1,1] from hardware min/max; deadzone 0.1 default (config).
- X axis → yaw left/right (or pitch if button 2 held); Y axis → pitch up/down;
  R (twist) → roll.
- Z (throttle), when `joy_throttle`:
  - Arcade: `z` mapped to 0..1; below deadzone → throttle 0; lower half maps to
    0..MAX_THROTTLE, upper half 0..MAX_WARP_THROTTLE.
  - Newtonian: forward/back thrust.
- Button 1 fires; button 2 swaps X axis to pitch. Dead controls ignored while dead.

---

## 6. Targets (NPC Spacecraft) & AI Strategies

### 6.1 Target state

Up to 32 targets. A target is "alive" while `age > 0`; `age` doubles as an in-use marker
and lifetime. Fields: pos/vel/view/up/right, name (≤32 chars), model index, score
(points awarded to player on kill), strategy, hidden/invisible/friendly flags,
shields/maxshields, `shieldregen` (default 5.0), `turnrate` (default 0.3), `maxvel`
(default 0.01), weapon index (default 4 = "Spare"), `msl_idle`, `range2` (distance² to
player, recomputed each frame).

Targets move with the **same rotation mechanics as the player** (§4.2, θ = THETA·dt),
but thrust uses `move_forward/backward · DELTAV · dt` with **no warp** and deflection set
by AI at `turnrate`/`maxvel` magnitude. Targets receive gravity only in network games.
AI thinks only when `range2 < TARG_MAXRANGE2` (50000 km) and target not hidden.
Cratering: a target inside a planet explodes and is destroyed (awarding score — quirk, §25).

### 6.2 Strategies (mission `strategy` keyword → AI behavior)

Distance gates (squared world units): `CUTOFFA` = 20000 km → ignore beyond (zero velocity);
`CUTOFFB` = 2000 km → pursue beyond this; `CUTOFFC` = 500 km → hold/brake inside this.

Common turn routine (`TurnToward(pos)` / `MoveToward(pos)`):

- Compute `v = pos − target.pos`, `r² = |v|²`. If `r² > CUTOFFA²`: zero velocity, stop.
- `alpha = v̂·right`, `beta = v̂·up`, `theta = v̂·view` (all dot products; **`theta` is a
  cosine, not an angle**).
- `alpha > 0` → yaw toward target side; else other side. `beta > 0` → pitch up; else down.
  Deflection = `turnrate`.
- **Fire when `theta > 0.9` (≈25.8° cone) AND `r² < weapon.range2`** → subject to
  `msl_idle > weapon.idle` (targets use `TARGET_MSL_IDLE`-era pacing via weapon table;
  default Spare idle 2.0 s).

| Strategy        | Behavior                                                                                                                                                  |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `donothing` (0) | No AI. Stationary drift only.                                                                                                                             |
| `sit1`          | Don't move; turn toward player; fire (naive aim).                                                                                                         |
| `sit2`          | Don't move; **predictive aim** at player (lead solver, §8.4); fire.                                                                                       |
| `sit3`          | Don't move; turn toward **nearest enemy** (any faction opposite; may be another NPC); fire (naive).                                                       |
| `sit4`          | Like sit3 but predictive aim.                                                                                                                             |
| `hunt1`         | Move toward player (`MoveToward`): thrust at `maxvel` when `r² > CUTOFFB²` and facing forward (else reverse); brake inside `CUTOFFC²`; fire when aligned. |
| `hunt2`         | Like hunt1 with predictive aim (falls back to hunt1 if no solution).                                                                                      |
| `hunt3`         | hunt1 toward nearest enemy, naive aim.                                                                                                                    |
| `hunt4`         | hunt3 with predictive aim (falls back to hunt3).                                                                                                          |

**Nearest-enemy selection** (`FindEnemy`): closest target of the opposite `friendly`
value (or the player if this target is hostile). Friendly targets ignore the player.

### 6.3 Target placement & defaults

- Missions place targets via `object` blocks at the mission **cursor** (§20).
- Defaults for a new object: model 0 (`null.tri`, invisible placeholder), score 0,
  strategy DONOTHING, enemy, weapon = Spare, maxshields 100, shieldregen 5.0,
  turnrate 0.3, maxvel 0.01, view `+X`, up `+Z`, velocity 0, visible.
- Killing a target: `player.score += target.score`, lock sanity re-check, and any
  enabled `destroy`-triggered events whose value matches the target's **name** fire.

---

## 7. Weapons

### 7.1 Weapon table (built-in defaults, 10 slots)

| #   | Name      | Speed (kps → u/s) | Yield | Idle (s) | Expire (s) | Renderer | Color          |
| --- | --------- | ----------------- | ----- | -------- | ---------- | -------- | -------------- |
| 0   | Laser     | 4000 → 0.6667     | 20    | 0.2      | 1.0        | 1        | yellow (1,1,0) |
| 1   | PhotonRay | 5000 → 0.8333     | 30    | 0.3      | 0.75       | 2        | blue (0,0,1)   |
| 2   | IonGun    | 4000 → 0.6667     | 30    | 0.5      | 1.5        | 3        | green (0,1,0)  |
| 3   | Disruptor | 3000 → 0.5        | 60    | 1.0      | 1.5        | 4        | yellow (1,1,0) |
| 4–9 | Spare     | 6000 → 1.0        | 15    | 2.0      | 1.0        | 0        | red (1,0,0)    |

- Range: `range2 = (speed · expire)²` (computed for all weapons; e.g. Laser ≈ 0.667 km/… → range² in unit space).
- Missions may redefine any weapon (name/speed(yield/idle/expire/renderer/color) — color
  is a 24-bit hex token, converted `/256` per channel — off-by-one quirk, §25).

### 7.2 Weapon renderers (visual styles)

| Renderer | Visual                                                                                                 |
| -------- | ------------------------------------------------------------------------------------------------------ |
| 0        | Spinning 6-point line star (3 crossed ±0.01 lines), spins about (0.3,1,0.6) at 360°/s of absT fraction |
| 1        | Identical to 0 (Laser uses this)                                                                       |
| 2        | Three orthogonal quads (cross) extended along velocity (`vel·0.1` trail) — "bolt" look                 |
| 3        | Solid tetrahedron (0.01 scale), spinning                                                               |
| 4        | 6-vertex random jittered line loop re-randomized **every frame** (crackling Disruptor)                 |

All drawn unlit, double-sided, in the weapon's color.

---

## 8. Missiles, Firing & Collision Detection

### 8.1 Firing

- Source: player (`Tab`, mouse drag, joystick button 1) or target AI.
- Rate limit: `player.msl_idle` (or target's) must be ≥ current weapon's `idle`; reset to 0 on fire.
- Muzzle point: player position offset by `−up · 0.01` (then FireMissile applies another
  `−up · 0.005` for friendly single-player launches).
- Velocity: `dir · weapon.speed + shooter.velocity` (missiles inherit ship momentum —
  Newtonian!). Direction = player `view` (or target `view`).
- Pools of 32; reuse finds a free slot or the oldest. `age = deltaT` marks in-use.
- Sound: `SOUND_FIRE` on launch.

### 8.2 Per-frame missile update (each live missile, in pool order)

1. `age += deltaT`; if `age > weapon.expire` → destroy (silent, no boom).
2. Planet check: if inside any non-hidden planet → boom at surface+5% with size
   `weapon.yield/100`, destroy missile.
3. Target check (see §8.3): if hit → §8.5.
4. Player check: hostile missile (`friendly == 0`), single-player only, player alive →
   if `Dist² < TARGDIST² (0.02²)` → §9.3.
5. Otherwise integrate: optional gravity (§14), `pos += vel·deltaT`.

> **Bug (preserve-or-fix decision):** after ANY of steps 1–4 triggers, the original
> `return`s from the whole missile loop — remaining missiles freeze for one frame. (§25)

### 8.3 Missile→target collision (OBB test)

For each valid target (alive, not hidden; single-player: `missile.friendly ≠ target.friendly`;
network: `missile.owner ≠ target`):

- `v1 = missile.pos − target.pos`.
- Project onto the target's three axes and test against the **model's local-space
  bounding box** (`lobound`/`hibound`, §19.3):
  - `d = v1·view` must be within `[lobound[0], hibound[0]]`
  - `d = v1·right` within `[lobound[1], hibound[1]]`
  - `d = v1·up` within `[lobound[2], hibound[2]]`
- First target passing all three = hit. (This is a world-space OBB built from the model's
  *model-space* bounds — assumes models are authored axis-aligned; fine for parity.)

### 8.4 Predictive aim solver (`Aim`)

Used by AI sit2/sit4/hunt2/hunt4 and by the **aiming cursor** on the HUD.

Given shooter (`pos0`, `vel0`), target (`pos1`, `vel1`), projectile speed `vel`:

- `va = pos1 − pos0`, `vb = vel1 − vel0`.
- Solve `|va + t·vb| = t·vel` → quadratic `A t² + B t + C = 0` where
  `A = |vb|² − vel²`, `B = 2 va·vb`, `C = |va|²`.
- `A == 0`: if `B == 0` no solution; else `t = −C/B`; reject `t < 0`.
- Else discriminant `D = B² − 4AC`; `D < 0` no solution; `D == 0` single root (reject
  `t ≤ 0`); two roots → pick the **least non-negative** one.
- Solution point: `vtarg = pos0 + va + t·vb`.

### 8.5 Missile hits target

1. Boom at missile position, size `yield/100`.
2. `target.shields −= yield` (floor 0).
3. Check `shields`-triggered events (value = target name, fvalue = threshold).
4. If shields ≤ 0 (and authority allows): boom at target position (size 1.0),
   `DestroyTarget` → score += target.score, lock recheck, `destroy` events fire.

### 8.6 Missile→player hit

- Screen flashes **red** (`palette_flash = 2`).
- `player.shields −= yield`.
- If `vulnerable` and shields < 0 → death handling (§9.3). Shields then reset to 100 if negative.

---

## 9. Shields, Damage & Death

### 9.1 Player shields

- Default max 100. Regenerate at `SHIELD_REGEN = 5/s`, capped at max, always (even while
  taking fire — no delay after hit).
- HUD shows a vertical bar right of the radar; color tiers: >66% green, >33% yellow,
  else red (unfilled portion darker, ×0.25 RGB).

### 9.2 Target shields

- Per-object `maxshields`, `shieldregen` (mission-tunable); regen in `MoveTarget`.
- Locked target's shields shown as a second HUD bar.

### 9.3 Death

- **Single-player:** immediate `InitPlayer()` + full mission reload (`ReadMission`) +
  message "You were killed!  Restarting mission." Score resets to 0 with the reload.
- **Network:** server broadcasts death; victim respawns at a safe spot (`RespawnOkay` —
  a position at least 2 planet radii from every planet, tries random points).
- DEAD1/DEAD2 state path exists (5 s timer → wait-for-key respawn) but SP death bypasses
  it (§25).

---

## 10. Explosions & Dynamic Lights

### 10.1 Explosion ("boom") anatomy

- Pool of 32. `Boom(pos, size)` finds free-or-oldest slot.
- **Every boom also flashes the whole screen white for one frame** (`palette_flash = 1`)
  and spawns a white dynamic point light at the blast.
- Lifetime `BOOM_TIME = 1.0 s`. Random roll angle about (1,0,1).
- Visuals (unlit, depth-write off, alpha-blended):
  1. Solid yellow sphere: grows `t/8` for first half, shrinks `(1−t)/8` after (t = age/lifetime).
  2. 20 sparkle points riding jittered icosahedron vertices outward (`boom_data[i]·t`).
  3. 20 translucent triangles (icosahedron faces) expanding to `t/2`, per-vertex colors
     from a warm palette (yellow-ish, R = 0.9+rnd(0.1), G = rnd(1.5), B = 0),
     fading with `u = 1−t` alpha.
- Icosahedron: 12 vertices (golden-ratio constants X=0.5257311, Z=0.8506508), 20 faces
  (fixed index table in orbit.h), each run jittered at init: vertex ×(0.9+rnd(0.2))×0.2.
- Explosion size scales the whole effect (`glScaled(size,size,size)`); typical sizes:
  1.0 (ship kill / crater), `yield/100` (weapon hits — Laser 0.2 … Disruptor 0.6).

### 10.2 Dynamic lights

- `NLIGHTS = GL_MAX_LIGHTS` slots (LIGHT1..LIGHTn; LIGHT0 is reserved as the sun).
- Free-or-oldest allocation. Light color = white × (1−t) fade of its boom; position
  relative to player. Destroyed with the boom.
- Base lighting model: ambient (0.01,0.01,0.01); LIGHT0 positioned at Sol relative to
  player (directional-like); two-sided lighting on; smooth shading (targets drawn flat).

---

## 11. The Solar System: Planets & Moons

### 11.1 Body table (complete — from `ResetPlanets`, index order is canonical)

> **Rewrite note:** the rewrite sources modern 2k textures (Solar-System-Scope set in
> `public/textures/`, with attribution) instead of the original 43 PPM maps, and
> Phobos/Deimos as GLB models. The table below remains canonical for **radii, distances,
> obliquities, and orbital periods**; texture-file columns map to the new set via
> `data/solar-system.json`.

Radius in km (÷6000 → units). Distances in millions of km; game value used unless
`realdistances` pref. Obliquity in degrees. Angular velocity = `0.004166/period`
deg/s (period in days; negative = retrograde). All bodies get a 256×256 PPM texture.

| #   | Name      | Radius km | Dist (game) | Dist (real) | Obliquity | Period (days)       | Texture                                                                   | Moon of                             |
| --- | --------- | --------- | ----------- | ----------- | --------- | ------------------- | ------------------------------------------------------------------------- | ----------------------------------- |
| 0   | Sol       | 696,000   | 0           | 0           | 0         | —                   | sol.ppm (special: unlit yellowish 0.8,0.8,0.6 sphere, color forced white) | —                                   |
| 1   | Mercury   | 2,440     | 5.79        | 50.79       | 0         | 87.969              | mercury.ppm                                                               | Sol                                 |
| 2   | Venus     | 6,052     | 10.82       | 108.2       | 177.3     | 224.7               | venus.ppm                                                                 | Sol                                 |
| 3   | **Earth** | 6,371     | 14.96       | 149.6       | 23.45     | 365.256             | earth.ppm                                                                 | Sol                                 |
| 4   | Moon      | 1,737.5   | 0.3844      | 0.3844      | 0         | 27.3                | moon.ppm                                                                  | Earth (3)                           |
| 5   | Mars      | 3,390     | 22.79       | 227.9       | 25.19     | 686.98              | mars.ppm                                                                  | Sol                                 |
| 6   | Phobos    | 13        | 0.00938     | 0.00938     | 0         | 0.319               | phobos.ppm                                                                | Mars (5)                            |
| 7   | Deimos    | 8         | 0.02234     | 0.02234     | 0         | 1.262               | deimos.ppm                                                                | Mars (5)                            |
| 8   | Jupiter   | 69,911    | 50          | 778.4       | 3.12      | 4332                | jupiter.ppm                                                               | Sol                                 |
| 9   | Io        | 1,821     | 0.421       | 0.421       | 0         | 1.769               | io.ppm                                                                    | Jupiter (8)                         |
| 10  | Europa    | 1,565     | 0.671       | 0.671       | 0         | 3.552               | europa.ppm                                                                | Jupiter (8)                         |
| 11  | Ganymede  | 2,634     | 1.070       | 1.070       | 0         | 7.155               | ganymede.ppm                                                              | Jupiter (8)                         |
| 12  | Callisto  | 2,403     | 1.883       | 1.883       | 0         | 16.69               | callisto.ppm                                                              | Jupiter (8)                         |
| 13  | Saturn    | 58,232    | 75          | 1427        | 26.73     | 10759               | saturn.ppm                                                                | Sol                                 |
| 14  | Mimas     | 198.8     | 0.185       | 0.185       | 0         | 0.942               | mimas.ppm                                                                 | Saturn (13)                         |
| 15  | Enceladus | 249.1     | 0.238       | 0.238       | 0         | 1.37                | enceladus.ppm                                                             | Saturn (13)                         |
| 16  | Tethys    | 529.9     | 0.294       | 0.294       | 0         | 1.888               | tethys.ppm                                                                | Saturn (13)                         |
| 17  | Dione     | 560       | 0.377       | 0.377       | 0         | 2.737               | dione.ppm                                                                 | Saturn (13)                         |
| 18  | Rhea      | 764       | 0.527       | 0.527       | 0         | 4.518               | rhea.ppm                                                                  | Saturn (13)                         |
| 19  | Titan     | 2,575     | 1.221       | 1.221       | 0         | 15.9                | titan.ppm                                                                 | Saturn (13)                         |
| 20  | Iapetus   | 718       | 3.561       | 3.561       | 0         | 79.33               | iapetus.ppm                                                               | Saturn (13)                         |
| 21  | Uranus    | 25,362    | 100         | 2871        | 97.86     | 30685               | uranus.ppm                                                                | Sol                                 |
| 22  | Miranda   | 235       | 0.130       | 0.130       | 0         | 1.413               | miranda.ppm                                                               | Uranus (21)                         |
| 23  | Ariel     | 580       | 0.191       | 0.191       | 0         | 2.52                | ariel.ppm                                                                 | Uranus (21)                         |
| 24  | Umbriel   | 585       | 0.266       | 0.266       | 0         | 4.144               | umbriel.ppm                                                               | Uranus (21)                         |
| 25  | Titania   | 789       | 0.436       | 0.436       | 0         | 8.706               | titania.ppm                                                               | Uranus (21)                         |
| 26  | Oberon    | 761       | 0.583       | 0.583       | 0         | 13.463              | oberon.ppm                                                                | Uranus (21)                         |
| 27  | Neptune   | 24,766    | 125         | 4498        | 29.56     | 60189               | neptune.ppm                                                               | Sol                                 |
| 28  | Triton    | 1,352.6   | 0.355       | 0.355       | 0         | −5.877 (retrograde) | triton.ppm                                                                | Neptune (27)                        |
| 29  | Proteus   | 218       | 0.118       | 0.118       | 0         | 1.122               | proteus.ppm                                                               | Neptune (27)                        |
| 30  | Pluto     | 1,137     | 150         | 5906        | 122.0     | 90465               | pluto.ppm                                                                 | Sol                                 |
| 31  | Charon    | 586       | 0.019       | 0.019       | 0         | 6.387               | charon.ppm                                                                | Pluto (30)                          |
| 32  | Charon2   | 150       | 0.019       | 0.019       | 0         | 6.387               | charon.ppm                                                                | Charon (31) — *joke/duplicate body* |
| 33  | New       | 856,080   | 1000        | 15906       | 122.0     | 90465               | new.ppm                                                                   | Sol — *"New" star*                  |

### 11.2 Placement math

- Each body has orbital angle `theta`; position = `(dist·sin θ, dist·cos θ, 0)` around its
  primary origin. Initial theta randomized `2·rnd(6.28)` (i.e. effectively uniform on
  [0, 4π] — quirk §25).
- **Moons:** local polar position around the primary, rotated about X by
  `−primary.oblicity`, then translated to the primary's absolute position. Moon orbits
  therefore lie in the primary's equatorial plane.
- Orbital motion (`orbit` pref): `theta −= angvel · deltaT · compression · π/180` per
  frame (deg/s → rad). Time compression (`k`/`K`, default 1.0) scales this only.
- Orbit lines (`o` toggle): 360-segment line loops at `dist` in the XZ→XY plane around
  Sol (blue) or around the primary (cyan, drawn transformed by primary obliquity); moons'
  orbit lines only drawn when primary is within 200 u.

### 11.3 Rendering details

- Textured spheres, GLU quadric, smooth normals, `GL_MODULATE`, texture REPEAT wrap,
  linear filtering; PPM loaded with row flip (`tex[255−y]`).
- Average texture color (used for far point-sprites and untextured mode) is computed as
  the per-channel mean of all 256×256 texels (note: divided by 256³, an intentional
  darkening — §25… actually it matches per-channel byte-sum/(256·256·256) = mean/256;
  preserve).
- Planet textures 2-D equirectangular on a Z-up sphere.

### 11.4 Names display (`n` toggle)

- Planets: blue labels; moons: cyan labels (moons only labeled within 2000 km-squared).
- Within 100 radii² of a planet, label becomes `Name:altitude_km` (altitude =
  (dist − radius)×6000).
- Targets: red (hostile) / green (friendly) labels; within weapon range,
  `Name:range_km`. Only drawn when the object's raster position is valid (in front of camera).

### 11.5 Space junk (motion cue)

- `j` toggle (default on). Eight small gray triangles at the corners of a unit cube
  anchored to `floor(player.pos)`, spinning about Y at 360°/s (phase from absT), each
  0.006-unit wide — gives a parallax sense of motion in empty space. Unlit, flat 0.5 gray.

---

## 12. Planetary Rings

Four rings, attached to fixed primaries with fixed radii (km ÷ 6000):

| Ring | Primary      | Inner r | Outer r | Texture          |
| ---- | ------------ | ------- | ------- | ---------------- |
| 0    | Jupiter (8)  | 102,000 | 129,130 | maps/jupring.ppm |
| 1    | Saturn (13)  | 74,400  | 140,154 | maps/satring.ppm |
| 2    | Uranus (21)  | 38,949  | 50,271  | maps/uraring.ppm |
| 3    | Neptune (27) | 42,000  | 63,000  | maps/nepring.ppm |

- Texture: 256×8 RGBA built from a 255×8 PPM; **alpha = blue channel** (transparent gaps
  where the source is dark); column 255 forced fully transparent (seam).
- Geometry: single-sided quad-strip annulus (32 sectors default), **unlit** (constant
  brightness), alpha-blended, depth-write OFF, backface culling OFF (drawn one-sided),
  rotated into the primary's obliquity plane.
- Alternates texture V coordinate per sector pair (parity flip 0↔1) — a quirk that gives
  a subtle stripe shimmer (§25).
- Hidden when primary hidden or beyond `range2 > 200²`. `r` key toggles all rings.

---

## 13. Starfield

> **Rewrite note:** the rewrite uses a Tycho-2 subset (VizieR I/259, ~71k stars,
> `data/starfield/stars.csv`, RA/DE/VTmag) instead of the hard-coded 2000-star list;
> sparse/dense modes become magnitude filters.

- Database: **2000 real stars** (Raul Alonso's `ssystem`): unit vectors (x,y,z) +
  apparent magnitude, brightest first (mag −1.40 … ~4+).
- Brightness = normalized (mag − min)/(max − min) over the full set (dense) and over the
  first 200 stars (sparse). Gray point sprites, size 1 px, drawn at `w = 0.001`
  (infinite), depth test/write off — pure skybox.
- Three modes cycled by `s`: **sparse** (brightest 200, default) → **dense** (all 2000) →
  off.
- Stars are fixed in world space (no parallax) — they rotate as you turn.

---

## 14. Gravity

- Toggle: `g` key (default **off**; single-player only).
- For every non-hidden planet within 200 u: `Δv += d̂ · G · mass / r²` where
  `G = 0.025`, `r` clamped ≥ `RMIN = 2.0`, `mass = radius³` (planet-relative units).
- Applies to: player (Newtonian model only), all missiles (always, when gravity on),
  and targets **only in network games**.
- Consequence: orbits are feasible; slingshots possible; planets pull you in if you linger.

---

## 15. Target Locking

- Lock state: `{target: index|−1, type: LOCK_ENEMY | LOCK_FRIENDLY | LOCK_PLANET}`.
- `l` cycles the type (message "Locking ENEMIES/FRIENDLIES/PLANETS"), `u` locks nearest
  matching, `y`/`Y` cycle next/previous matching (wrap-around search skipping current).
- Eligibility: alive, not hidden, not invisible, correct faction; single-player also
  requires `range2 < TARG_MAXRANGE2` (network games may lock any distance).
- Planet lock: any non-hidden planet (moons cycled only within 5000 km²).
- `CheckLock` sanity: unlock if object destroyed/hidden/invisible/out of range; auto-switch
  type if a friendly becomes an enemy target etc. (betray events re-check).
- Lock drives: radar blip size, HUD name/range/shields readouts, on-screen 16×16 bracket
  cursor (red hostile / green friendly / blue planet / cyan moon), and the **aiming
  cursor** (§17.4).

---

## 16. Waypoints

- Up to 32 per mission (`waypoint` token adds the current cursor position).
- `player.waypoint` = selected index or −1; `[`/`]` cycle (prev from −1 → last;
  past last → −1).
- Display: white on-screen cursor (§17.4), white radar blip, HUD line `N:range_km`
  (1-based index). No auto-navigation — pure visual reference.

---

## 17. HUD — Complete Breakdown

All HUD geometry derives from the radar frame: center `(W/2, H/8)`, radius `H/8 − 10`.
Coordinates are pixels, origin bottom-left (GL convention). Toggled wholesale by `h`.

### 17.1 Layout

| Element                                                  | Position                                               | Content                                                                |
| -------------------------------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------- |
| Center crosshair                                         | screen center                                          | 8×8 bitmap, gray 0.8                                                   |
| Radar                                                    | top-center circle                                      | §17.2                                                                  |
| Throttle bar                                             | left of radar (`cx − 1.4r`, spanning `±0.9r` vertical) | §17.3                                                                  |
| Velocity text                                            | left of throttle                                       | speed in km (`                                                         | vel | ·6000`), blue at 0, green moving forward, red moving backward |
| Target name+range                                        | right of radar (`cx + 2.0r`, top)                      | `Name:range_km`, red/green by faction; planet lock shows surface range |
| Waypoint info                                            | under target range                                     | `N:range_km`, light gray                                               |
| Weapon name                                              | right of radar, bottom                                 | magenta 0.8/0/0.8 when ready to fire, gray otherwise                   |
| Player shields bar                                       | `cx + 1.2r`                                            | vertical bar, green/yellow/red tiers                                   |
| Target shields bar                                       | `cx + 1.5r`                                            | same scheme                                                            |
| FPS / bandwidth                                          | bottom-left corner                                     | when `F` on: `fps: N.N`, `R:recv_bps` (red), `S:xmit_bps` (green)      |
| Console                                                  | bottom-left, 10 lines                                  | §18.1                                                                  |
| Center message                                           | mid-screen, orange                                     | §18.2                                                                  |
| Lock cursor, aim cursor, motion cursors, waypoint cursor | world-anchored                                         | §17.4                                                                  |

### 17.2 Radar (Wing Commander-style)

- Circle: dark navy fill (0,0,0.1) with stipple pattern, dark-yellow border (0.3,0.3,0),
  inner half-radius circle, four diagonal tick lines at 45°.
- **Projection math** (per object at world `v`):
  - `d = normalize(v − player.pos)`;
  - `radarR = view · d` (cosine of angle off nose);
  - perpendicular component `v4 = d − (view·d)·view` normalized;
  - radial fraction `r = (1 − radarR)/2` — center = directly ahead, edge = directly behind;
  - `x = cx − fradius·r·(right·v4)`, `y = cy + fradius·r·(up·v4)`.
- Blips: planets blue (moons cyan; moons only when within 1000 km²), targets red/green by
  faction (only within TARG_MAXRANGE), missiles yellow 1px, current waypoint white 2px.
  Locked target drawn 3px, others 2px; locked planet 4px.

### 17.3 Throttle bar

- Newtonian: bipolar bar — top half forward (green 0/0.75/0), bottom half backward
  (red); fill proportional to `move_forward`/`move_backward` (0..1). Yellow border while
  warping.
- Arcade: unipolar bar 0..MAX (green on dark green); border when past MAX_THROTTLE
  (warp zone). Bar uses the same stipple pattern as the radar.

### 17.4 World-anchored cursors (GLUT bitmaps)

| Cursor                | Bitmap (hex rows)         | Color                           | Shown when                                                                                         |
| --------------------- | ------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------- |
| Lock bracket (16×16)  | `ff ff 80 01 ×13, ff ff`  | red/green/blue/cyan             | locked object on screen                                                                            |
| Aim cursor (8×8)      | `81 42 24 00 00 24 42 81` | yellow                          | locked hostile within weapon range and a trajectory solution exists (position = Aim solver output) |
| Motion cursor (8×8)   | `18 24 42 81 81 42 24 18` | green (forward) / red (reverse) | Newtonian mode, moving; drawn along ±velocity direction                                            |
| Waypoint cursor (8×8) | `3c 00 81 81 81 81 00 3c` | white-blue (0.8,0.8,1.8)        | waypoint selected                                                                                  |

All world cursors are only drawn if the projected raster position is valid (in front of
the camera). The center crosshair bitmap: `10 10 00 c6 00 10 10 00`.

---

## 18. Console & Center-Screen Messages

### 18.1 Console (Cprint)

- 10-line ring buffer, bottom-left, green (0, 0.8, 0.2), Helvetica-10 (~10 px lines).
- Each line lives **3 seconds** (`CONSAGE`) then vanishes (lines above don't shift; the
  oldest surviving lines simply stop rendering).
- Used for all toggle confirmations ("Gravity ON", "NEWTONIAN flight model", …), chat,
  kill feeds, netcode stats.
- `c` clears; chat shows as `Name: message`.

### 18.2 Center message (Mprint)

- Orange (1.0, 0.5, 0.0) text centered vertically around mid-screen; short messages
  centered horizontally, multi-line wrapped at ¾ screen width from a ⅛-screen left margin.
- **Newline escape is a literal backslash `\`** in mission files (rendered as a line
  break). Word-wrap at spaces for long lines.
- Lifetime 30 s (`MSG_MAXAGE`); `m` toggles hide/show; typing pauses aging.
- Each new message plays `SOUND_COMM` (communicator blip) if sound on.
- Mission briefings are shown automatically on mission load and re-shown with `b`.

---

## 19. Models: `.tri` & AC3D Formats

### 19.1 `.tri` triangle format (plain text)

One triangle per line: **9 floats + 1 hex color token**:

```txt
x1 y1 z1  x2 y2 z2  x3 y3 z3  0xRRGGBB
```

- Coordinates are divided by **100** on load (model units → world units).
- Each triangle gets a **flat face normal** computed by cross product at load.
- Triangles sharing a color hex can merge into triangle strips at draw time
  (original optimization; Babylon meshes handle this natively).
- Vertices are de-duplicated by exact coordinate equality.
- `null.tri` is an empty placeholder (used as default object model — invisible).

### 19.2 AC3D (`.ac`) support

Full AC3D object-file parser (materials with ambient/diffuse/specular/emission, RGB or
SGI texture files, smooth/flat surfaces, backface culling flag, nested objects/kids,
local transforms). Textures loaded from the model's directory. Ships were authored in
AC3D by Andy Colebourne / community. Missions reference `.ac` directly (`model` value);
`.tri` is the fallback/pre-converted format.

### 19.3 Model record & bounding volumes

Each of 32 model slots stores: name, display list, **axis-aligned bounding box**
(`lobound`/`hibound` in model space) and bounding-sphere radius. The bounding box is the
hit volume for missiles (§8.3). In **network games every model is rescaled to a bounding
radius of 0.030** for fairness (single-player keeps authored scale).

### 19.4 Model inventory (ships/objects available)

- Ships: `light1`, `light2` (default player ship), `medium1`, `heavy1`, `fight1`,
  `freight1`, `trans1` (+ TIE-fighter-style model contributed by community).
- Stations: `station1`–`station4`.
- Structures: `base1`, `base2`, `platform`, `solar1`, `solar2`, `comm1`.
- Artifacts: `artifact1`, `portal1`, `eject1`, `dest1`.
- `null` (empty).
- A GLB conversion pipeline already exists at `~/Dev/orbit/model-converter/convert.mjs`
  (pure Node, no deps): parses `.tri`/`.ac`, groups triangles by color into PBR materials,
  flat normals, emits binary glTF. Reuse/port this for the rewrite's asset pipeline.

---

## 20. Mission File Format — Complete Grammar

> **Rewrite note:** the rewrite does *not* parse `.msn` (no custom formats — coding
> standard 6). Missions live as JSON under `data/missions/` validated by
> `mission.schema.json` (Y-up coords, GLB models). This section documents the legacy
> format and — more importantly — the *semantics* (cursor, object properties, defaults,
> loader reset rules) the JSON schema must preserve.

Mission files live in `missions/*.msn` (+ `.inc` include files). Whitespace-separated
tokens; `/* … */` comments (token-based, not line-based). Files are read through a stack
of up to 16 open files (`include`). Case-insensitive keywords. A "cursor" is global state
shared by placement tokens.

### 20.1 Top-level tokens

```txt
cursor { ... }            set the mission cursor
player { }                place the player at the cursor (velocity zeroed)
waypoint { }              add cursor position as a waypoint
object { ... }            spawn a target/spacecraft at the cursor
briefing { ... }          mission briefing text (shown on load, `b` to re-show)
event { ... }             define a trigger/action event (§21)
planet { ... }            modify a planet (§20.4)
weapon { ... }            modify a weapon (§20.5)
include filename          push another mission/.inc file
verbose | terse           loader debug logging to orbit.log
```

Any other token at top level is skipped with a log warning (not fatal).

### 20.2 `cursor`

Inside braces, tokens are consumed **in order, cycling x→y→z**:

- A numeric token (optionally `+`/`-` prefixed): **absolute** (no sign) or **relative**
  (`+100`, `-50`) — value interpreted as **kilometers, divided by KM_TO_UNITS1 (6000)**
  for x/y/z… note this uses the *radius* divisor, so "15000" = 2.5 units.
- A bare word: looked up as a **planet name** first, then an existing **target name**;
  sets the cursor to that object's position (overrides the whole vector).
- Example: `Cursor { Earth -15000 }` → cursor = Earth's position with z (third component)
  offset by −15000/6000 = −2.5.

### 20.3 `object` block properties

| Property        | Type    | Default              | Notes                                                                     |
| --------------- | ------- | -------------------- | ------------------------------------------------------------------------- |
| `model name`    | string  | `null.tri` (model 0) | `.tri` or `.ac`; load failure logs and keeps model −1 (object undrawable) |
| `name token`    | string  | model name           | identity for events/lookups                                               |
| `score N`       | int     | 0                    | points on kill                                                            |
| `strategy s`    | keyword | donothing            | `sit1..4`, `hunt1..4`, `donothing`                                        |
| `hidden`        | *(any)* | 0                    | **always sets hidden=1 regardless of value** (§25)                        |
| `invisible`     | *(any)* | 0                    | same quirk                                                                |
| `friendly`      | *(any)* | 0                    | same quirk                                                                |
| `weapon N`      | int     | 4 (Spare)            | clamped to 0..9                                                           |
| `maxshields N`  | float   | 100                  | also sets current shields                                                 |
| `shieldregen N` | float   | 5.0                  |                                                                           |
| `turnrate N`    | float   | 0.3                  | AI turn deflection                                                        |
| `speed N`       | float   | 0.01                 | AI max thrust (maxvel)                                                    |

### 20.4 `planet` block

Select via `name PlanetName` (must exist), then:

| Property       | Effect                                                             |
| -------------- | ------------------------------------------------------------------ |
| `newname X`    | rename planet (affects cursor lookups/labels)                      |
| `reposition`   | move planet to the current cursor                                  |
| `hidden`       | hide planet (removes from gravity/InsidePlanet too)                |
| `map file.ppm` | swap texture                                                       |
| `oblicity deg` | set axial tilt                                                     |
| `radius km`    | set radius (÷6000; recomputes radius², mass=r³, rebuilds geometry) |

### 20.5 `weapon` block

Select via `index N` (0..9), then `name`, `speed` (km/s ÷6000), `yield`, `idle` (s),
`expire` (s), `renderer` (0..4), `color 0xRRGGBB` (÷256 per channel — off-by-one §25).
Ranges recomputed at block close.

### 20.6 `briefing`

All tokens between braces are concatenated with spaces into a ≤4096-char message; `\`
sequences become newlines when displayed. Displayed automatically after mission load.

### 20.7 Loader semantics

- Loading a mission fully resets: targets, events, weapons (to defaults), planets (to the
  built-in table), waypoints, lock, score, and briefing.
- After load: mission appended to the saves list (§23.2) and briefing shown.
- `verbose` logs cursor/property resolutions to orbit.log.
- Fatal errors (missing `{`, unexpected EOF) **exit the program** in the original — the
  rewrite should surface parse errors gracefully instead (documented deviation).

---

## 21. Event System — Complete Reference

32 concurrent events. Each event: optional `name`, one trigger, up to 64 actions,
optional `enabled`/`disabled` state, position = cursor at parse time. Events are
**one-shot**: once triggered, the event deactivates and frees its strings.

### 21.1 Triggers (`trigger` keyword + `value`)

| Trigger    | Value          | Fires when                                                                      |
| ---------- | -------------- | ------------------------------------------------------------------------------- |
| `true`     | —              | Immediately on first event evaluation (next frame)                              |
| `approach` | km             | Player within value of event position (distance² compare; value ÷6000 at parse) |
| `stopnear` | km             | Player velocity is exactly zero AND within value of event position              |
| `depart`   | km             | Player **beyond** value from event position                                     |
| `destroy`  | target name    | Named target destroyed (checked in kill path, not per-frame)                    |
| `shields`  | `TargetName N` | Named target's shields drop to ≤ N (checked on missile hit)                     |
| `score`    | integer        | `player.score ≥ value`                                                          |
| `alarm`    | seconds        | Countdown timer; fires when it reaches 0 (a mission "clock")                    |

Notes: approach/stopnear/depart values are km, converted ÷6000 when the event block
closes. `shields` value is two tokens (`name number`) parsed into string + float.
Event positions are the cursor **at parse time** (frozen; planets moving away don't
drag the trigger with them — preserve or decide deliberately).

### 21.2 Actions (`action` keyword + optional `value`)

Multiple `action` blocks per event execute in order when the trigger fires.

| Action                        | Value                               | Effect                                                                |
| ----------------------------- | ----------------------------------- | --------------------------------------------------------------------- |
| `message`                     | text (`{…}` braced or single token) | Show center-screen message (§18.2)                                    |
| `hide` / `unhide`             | target name                         | Toggle target's hidden flag (hidden targets: no draw, no AI, no hits) |
| `destroy`                     | target name                         | Kill target immediately (awards score, fires destroy events)          |
| `score`                       | int                                 | Add to player score                                                   |
| `enable` / `disable`          | event name                          | Toggle another event's enabled flag                                   |
| `loadmission`                 | filename                            | **Load another mission and return immediately** (campaign chaining)   |
| `stop`                        | —                                   | Zero player velocity                                                  |
| `boom`                        | float                               | Explosion at the event's position, scaled by value                    |
| `flash`                       | —                                   | White screen flash                                                    |
| `moveobject`                  | target name                         | Teleport target to event position                                     |
| `moveplayer`                  | —                                   | Teleport player to event position                                     |
| `moveplanet`                  | planet name                         | Teleport planet to event position                                     |
| `hideplanet` / `unhideplanet` | planet name                         | Toggle planet visibility                                              |
| `betray`                      | target name                         | **Flip** the target's friendly flag                                   |

After all actions run, the event's slot is freed (re-triggerable only by re-parsing the
mission) and the target lock is sanity-checked.

### 21.3 Event evaluation order

`DoEvents()` runs once per frame **after** movement/collisions, scanning slots 0..31;
`true`-triggered events fire on their first evaluated frame. Destroy/shields triggers are
checked inline at their event sites (kill path / hit path), never in DoEvents.

### 21.4 Campaign flow (observed in shipped missions)

Training missions chain via `alarm` countdowns + `loadmission` (e.g. train01 → train02 →
…). Story missions use `destroy`/`score`/`stopnear` triggers around bases and
`loadmission win.msn` / `lose.msn` endings. `.inc` files hold shared squad/base blocks.

---

## 22. Sound

Three non-positional, pre-cached samples (single instance each; a sound is not restarted
while already playing):

| Slot       | File                      | Trigger                                           |
| ---------- | ------------------------- | ------------------------------------------------- |
| SOUND_FIRE | `sounds/phaser.wav`       | Any missile launched (player or NPC)              |
| SOUND_BOOM | `sounds/explosion1.wav`   | Every explosion                                   |
| SOUND_COMM | `sounds/communicator.wav` | Every center-screen message (except while typing) |

`e` toggles all sound. (Original backends: DirectSound on Windows, ESD on Linux, dummy
elsewhere — the rewrite uses Web Audio via BabylonJS.)

---

## 23. Preferences, Saves, Screenshots & Logging

### 23.1 Preferences (`prefs.txt`, key-value text, read at start / written at quit-with-save)

Complete directive list: `mission`, `screenwidth`, `screenheight`, `fullscreen`,
`gamemode`, `name`, `model`, `vulnerable`, `fov`, `joy_throttle`, `deadzone`, `starfield`,
`drawhud`, `showfps`, `gravity`, `draw_orbits`, `orbit`, `compression`, `junk`, `sound`,
`show_names`, `screen_shot_num`, `rings`, `ring_sectors`, `textures`, `realdistances`,
`weapon`, `mouse_control`, `mouse_flipx`, `mouse_flipy`, `flightmodel`, `fullstop`,
`superwarp`, `port`, `posx`, `posy`, `posz`, `slices0/1/2`, `stacks0/1/2`.

Defaults (from `InitStuff`): starfield sparse(1), drawhud on, gravity off, junk on,
sound on, rings on, textures on, realdistances off, mouse_control on, flightmodel
Newtonian, fullstop on, superwarp on, compression 1.0, planet detail 3×7 / 6×13 / 12×24,
player "Sparky" / light2.tri. Rewrite: persist to `localStorage` under the same keys.

### 23.2 Save games (`saves.txt`)

- 10 slots; each = mission filename + load timestamp. Every mission load MRUs a new
  entry (deduped by filename, most-recent first).
- `L` shows the list (paused, `STATE_LOADGAME`); number keys 0–9 load; any other key
  resumes. Loading = full `ReadMission` (not a mid-mission snapshot — the original has
  **no true save-state persistence**, only mission replay). Preserve this semantic or
  upgrade deliberately.

### 23.3 Screenshots (`P` key)

Framebuffer → PPM file `orbitNNN.png`-style sequence (`orbit%03d.ppm`), counter persisted
in prefs. (Rewrite: canvas PNG download.)

### 23.4 Logging

All diagnostics go to `orbit.log` with timestamps, flushed per line. Mission parse
errors dump the last 10 tokens read.

---

## 24. Network Play (documented for future multiplayer — NOT in rewrite v1)

> **Rewrite note:** multiplayer ships in a later phase over **Steam networking**
> (`steamworks.js`, P2P lobbies) inside the Electron build — *not* raw TCP. This section
> is retained as the semantics checklist: the original server's authority model
> (server owns AI, hits, kills) maps to a host-authoritative peer, and the message set
> below (POSS/POSL/PLAN/FIRE/MHIT/MDIE/CRAT/FLAG…) is the v2 packet checklist.

TCP, port **2061**. One authoritative **server** + up to 16 **clients**; the server also
flies a ship. Server owns AI targets, damage resolution, kill attribution.

- **ASCII control packets** (newline-terminated): `HELO`, `WELC`, `POSS`/`POSL`/`POSN`/
  `POSU` (positions short/long/normal/urgent — pos, vel, view, up + 8 move flags),
  `PLAN` (planet theta), `VCNT` (vacancy), `PING`, `CMSG` (chat relay), `FIRE`, `NAME`,
  `MODL`, `VERS` (version handshake — mismatch tolerated with warning), `MHIT`, `MDIE`,
  `CRAT`, `FLAG` (game flags bitmask: gravity/flightmodel/fullstop/realdistances/orbit),
  `GBYE`, `MESG`.
- **Binary packets** (magic `0x56`, size byte, typed fields `c` char / `F` float /
  `f` unit float / `V` vector / `v` unit vector) for position-frequency traffic; endian
  checked at startup.
- Timing: client position reports every 0.33 s (adaptive 0.33/0.66/1.0), urgent reports
  on state changes; server pings every 20 s; client-idle timeout 60 s, server 120 s;
  roll calls every 30 s. Bandwidth shown via `F` overlay.
- Local player is mirrored into a target slot; remote players are targets with per-client
  state (ping, frags/kills).
- Flags sync: gravity, flight model, fullstop, real distances, orbital motion are
  server-set and broadcast.

For the rewrite: keep all simulation state (positions, shields, score, event system)
transport-agnostic; a future v2 can add a `NetTransport` interface without touching
entities.

---

## 25. Known Bugs, Quirks & Dead Code

**Decide per item: preserve (parity) or fix (modernize). Never inherit silently.**

1. **Missile loop `return` bug** — any missile expiry/hit `return`s from `MoveMissiles`,
   stalling all other missiles for that frame. Fix in rewrite (use `continue`).
2. **`hidden`/`invisible`/`friendly` object props ignore their argument** — presence of
   the keyword alone sets the flag to 1 (`ObjHidden(t, atoi(token))` assigns 1
   unconditionally). Documented mission behavior may depend on it.
3. **Double age increment** — target `age` is bumped in both `MoveTargets` and
   `DrawTarget`; with draw always running, targets age ~2× (affects "oldest" recycling
   only; harmless but real).
4. **Target crater scoring** — a target that flies into a planet is "destroyed", paying
   the player its full score even though the player did nothing.
5. **Planet-crash boom position bug** — for targets, the boom is placed at
   `pos·1.05` (scaled *world* position, ignoring the planet center) rather than
   `planet.pos + dir·r·1.05` (player path does it correctly).
6. **`RandomPlanets` doubles the range** — `theta = 2·rnd(6.28)` → [0, 4π] (harmless,
   angles wrap).
7. **Weapon color ÷256 not ÷255** — colors slightly dark (0xFF → 0.996).
8. **`range2` naming** — target/planet `range2` are squared distances, but the fire
   check compares `r` (already squared) to `weapon.range2` (also squared) — correct but
   easy to misread; `MoveToward` re-checks `r > CUTOFFA²` twice.
9. **DEAD1/DEAD2 unreachable in single-player** — death restarts the mission directly;
   `DEAD_TIME`/`dead_timer` never engaged (server-side death uses them).
10. **STATE_GETTEXT unused**; `MSL_EXPIRE`, `MSL_IDLE`, `TARGET_MSL_IDLE`, `MSL_MIN_AGE`,
    `MSL_VEL`, `MINFIREDIST`, `MAXFIREDIST` constants defined but superseded/unused.
11. **Ring texture parity flip** — alternating V coords per quad pair (visual shimmer).
12. **Planet average color divided by 256³** — effectively mean/256 (very dark point
    sprites); looks intentional-ish; keep if it matches reference visuals.
13. **Sun is planet[0] with special-casing everywhere** (`p == 0`: unlit, no texture,
    excluded from orbits/gravity-ish paths) — port as an explicit `isStar` concept instead.
14. **Missiles can hit the shooter's own faction's targets? No** — friendly check is
    binary; but in network mode the check is `owner != t` rather than faction, letting
    cross-client friendly fire behave differently. Documented divergence.
15. **`Aim` treats `A==0 && B==0` as no-solution** and rejects negative t — keep.
16. **Keyboard uses raw scancodes with case folding fudges** (a/A, z/Z) — rewrite maps to
    modern `KeyboardEvent.code` + shift state.
17. **`PlayerFires` unpauses the game** (`paused = 0` at entry) — firing while paused
    resumes play. Quirk; probably fix.
18. **Joystick: Windows-only** in the original; modern rewrite should use the Gamepad API.
19. **`still` transition reporting** — network-only nicety, ignore for v1.
20. **Text input auto-submits at 127 chars** (calls the callback without Enter).

---

## 26. Content Inventory

### 26.1 Ships & missions shipped (for parity checklist)

- Training: `train01`–`train04.msn` (movement, weapons, basics).
- Story: `mars1`–`mars5`, `jupiter1`–`jupiter5`, `saturn01`–`saturn04`, `titan01`–`03`,
  `neptune1`–`2`, `uranus01`, `pluto1`, `dione01`, `bertha1`–`2` (rescue narrative),
  plus `win.msn`, `lose.msn`, `null.msn`, `template.msn`.
- Shared includes: `squad1`–`squad5.inc`, `bertha.inc`, `coll1`–`coll3.inc`,
  `earthbase.inc`, `iobase.inc`, `marssci.inc`, `titanbase.inc`.

### 26.2 Asset files to convert

- **Textures:** 39 × 256×256 PPM (P6) planet maps + 4 ring maps (255×8) in `maps/`.
  PPM→PNG/WebP conversion needed (raw P6 after 3 header lines).
- **Models:** 27 objects × {.tri, .ac} + pre-converted GLB set in `models/` subdirs
  (ships/, stations/, structures/, artifacts/) via the existing `model-converter`.
- **Sounds:** 3 × WAV (`phaser.wav`, `explosion1.wav`, `communicator.wav`).
- **Star data:** `src/stars.h` — 2000 × (x, y, z, magnitude) floats → export as JSON/TS.

### 26.3 Reference visuals

`doc/hud.gif`, `doc/aim.gif`, `doc/waypoint.gif`, `doc/center.gif`, `doc/backward.gif`,
`doc/OGL_sm.gif` — original screenshots of each HUD element (useful for pixel-parity
checks of the HUD port).

---

*End of specification. Generated from ORBIT v1.01 source (`~/Dev/orbit/src`, 18,416
lines) on 2026-12-21. Every constant, formula, and behavior above was extracted
directly from the C source; section numbers are cited by the implementation plan.*
