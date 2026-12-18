# Orbit Second Stage — Agent Notes

## Visual iteration: the `shot` tool (you CAN see the game!)

This project has a headless screenshot tool so agents can visually verify
game rendering without asking the user for screen captures.

**Run it:**

```bash
npm run shot                                        # → .screenshots/latest.png
npm run shot -- --out .screenshots/hud-v2.png       # named iteration shots
npm run shot -- --wait 5000                         # longer scene settle time (ms)
npm run shot -- --width 1920 --height 1080          # custom resolution
npm run shot -- --selector "#some-element"          # crop to a DOM element
npm run shot -- --url "https://localhost:5173/?debug=1"
```

**How it works:** `scripts/screenshot.mjs` uses `playwright-core` with the
system Google Chrome (no browser download), `ignoreHTTPSErrors` for the
vite-plugin-mkcert self-signed cert, and SwiftShader flags so Babylon.js
WebGL renders fully headless. It waits for a `<canvas>` plus a settle delay
before capturing.

**Workflow for visual tasks (HUD design, rendering tweaks):**

1. Requires the Vite dev server to be running (`npm run dev`).
2. Capture: `npm run shot -- --out .screenshots/<descriptive-name>.png`
3. Read the PNG back with your image-reading tool and compare against the
   reference / previous iteration.
4. Adjust code → re-shoot → re-compare. Iterate autonomously; do NOT ask
   the user to capture screenshots unless headless rendering genuinely
   can't show the state you need (e.g. state that requires live input).

**Caveats:**

- Headless Chrome starts a *fresh* game state each shot. If you need a
  specific game state (menu, paused, in-flight), prefer a debug query param
  or extend the script with `page.evaluate()` / keyboard-mouse scripting.
- Screenshots land in `.screenshots/` which is gitignored — safe to litter.
- The reference screenshot from the original game lives in the workspace
  (ask the user where if you don't know; check for image files first).