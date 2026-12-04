/**
 * Whether the renderer should run in debug mode.
 *
 * There are two ways to turn it on:
 *
 * - a `?debug` or `?dev` query parameter, so an already-built bundle can be
 *   poked at without rebuilding it (production on GitHub Pages, say);
 * - `VITE_DEBUG=true` baked in at build time by `npm run buildDbg` and the
 *   `app:*Dbg` scripts. Vite replaces `import.meta.env.VITE_DEBUG` with the
 *   literal build-time value, so this branch constant-folds to `false` in a
 *   normal release and costs nothing.
 *
 * A plain `npm run build` has neither, so this returns false.
 *
 * @returns True when debug logging and the Babylon inspector should be enabled.
 */
export function isDebugEnabled(): boolean {
    const urlParams = new URLSearchParams(globalThis.location.search);
    return (
        urlParams.has("debug") ||
        urlParams.has("dev") ||
        import.meta.env.VITE_DEBUG === "true"
    );
}
