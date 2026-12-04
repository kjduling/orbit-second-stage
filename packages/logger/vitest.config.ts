import { defineConfig } from "vitest/config";

// The logger is a leaf package with no renderer dependencies, so tests run in
// the default node environment with no setup file.
export default defineConfig({
    test: {
        environment: "node",
        include: ["tests/**/*.test.ts"],
        coverage: {
            provider: "v8",
            reportsDirectory: "coverage",
            reporter: ["text", "html", "lcov", "json"],
            include: ["src/**"],
            exclude: ["tests/**", "**/*.config.*"],
        },
    },
});
