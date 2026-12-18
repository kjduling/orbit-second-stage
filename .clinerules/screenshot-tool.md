# Screenshot tool — you can see the game

This project ships a headless screenshot tool. Use it to visually verify
game rendering instead of asking the user for screen captures.

- Full docs: `AGENTS.md` (section "Visual iteration: the `shot` tool")
- Quick start: `npm run shot -- --out .screenshots/<name>.png`
  (requires the Vite dev server running on https://localhost:5173/)
- After any visual change (HUD, rendering, layout): capture, read the PNG
  back with your image tool, compare, adjust, re-shoot. Iterate on your own.