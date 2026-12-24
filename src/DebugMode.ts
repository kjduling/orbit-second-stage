/**
 * Debug-mode gate for the dev-only tooling (Babylon inspector shortcut in
 * src/Main.ts; logging discipline per implementation_plan.md, Code Conventions
 * rule 8). Ported from the ../SAVE-orbit-second-stage-SAVE precedent.
 *
 * There are two ways to turn debug mode on:
 *
 * - a `?debug` or `?dev` query parameter, so an already-built bundle can be
 *   poked at without rebuilding it (Kevin's temporary escape hatch for
 *   release builds — a production URL gains the inspector only while the
 *   parameter is present);
 * - `VITE_DEBUG=true` baked in at build time by `npm run buildDbg` and the
 *   `app:*Dbg` scripts. Vite replaces `import.meta.env.VITE_DEBUG` with the
 *   literal build-time value, so this branch constant-folds to `false` in a
 *   normal release and costs nothing.
 *
 * A plain `npm run build` has neither, so this returns false. Note the dev
 * server (`npm run dev`) does not need either flag: src/Main.ts treats
 * `!import.meta.env.PROD` as debug-on by itself, per Kevin's request that the
 * inspector stay available during development.
 *
 * @returns True when debug tooling should be enabled for this run.
 */
export function isDebugEnabled(): boolean {
  const urlParams = new URLSearchParams(globalThis.location.search);
  return urlParams.has('debug') || urlParams.has('dev') || import.meta.env.VITE_DEBUG === 'true';
}
