import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Separate from the app's vitest.config.ts on purpose. The engine runs in the
// default node environment with no browser setup file: tests that need a scene
// use Babylon's NullEngine, which builds a real Scene and node graph with no GPU
// or canvas. That is also how the headless authoritative host will run.
export default defineConfig({
    resolve: {
        alias: {
            // Run against the logger's source rather than its built dist. The
            // engine's package.json points "@orbit-second-stage/logger" at ./dist, so without
            // this alias the engine test suite fails to load after `npm run
            // clean` (which wipes every package's dist) until someone rebuilds
            // the workspace. Tests stay hermetic and pass from a clean
            // checkout; the built dist is still what consumers import.
            "@orbit-second-stage/logger": resolve(fileURLToPath(new URL(".", import.meta.url)), "../logger/src/index.ts"),
        },
    },
    test: {
        environment: "node",
        include: ["tests/**/*.test.ts"],
        coverage: {
            provider: "v8",
            reportsDirectory: "coverage",
            reporter: ["text", "html", "lcov", "json"],
            include: ["src/**"],
            exclude: ["tests/**", "**/*.config.*"],
            // The engine is the one package with a hard coverage bar: it is the
            // reusable, independently consumable core, so regressions there are
            // expensive. 80% is the floor set by the foundation ticket.
            thresholds: {
                lines: 80,
                functions: 80,
                branches: 80,
                statements: 80,
            },
        },
    },
});