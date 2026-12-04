import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

/**
 * Proves the three lint traps wired in eslint.config.js are live:
 *
 *  1. the engine import boundary (`no-restricted-imports`),
 *  2. the type-aware floating-promise gate
 *     (`@typescript-eslint/no-floating-promises`), and
 *  3. the serial-await-in-a-loop guard (`no-await-in-loop`).
 *
 * The config is asserted directly first (fast), then the rules are exercised
 * through ESLint's Node API so a broken project service can't silently disable
 * them. `npm run lint` in CI applies the same rules to every real source file.
 */

// The project service only knows about files that exist on disk, so the virtual
// probe is granted a default project. The repository config is still loaded and
// applied on top. All probes share one path so the TypeScript program they need
// is built once.
const ENGINE_PROBE = "packages/engine/src/__lint_probe__.ts";
// Budget for the warm path. Once the program exists each probe lints in well
// under a second, so this only has to absorb rule execution.
const LINT_TIMEOUT_MS = 30_000;
// Budget for the one-off cold start: the first `lintText` makes the project
// service build the TypeScript program the type-aware rules need. That build
// costs ~5s on an idle machine but scales with machine load (measured ~10s
// under 12-core saturation, and >30s on a heavily contended box), which used
// to blow the per-test budget of whichever probe happened to run first.
// It is paid once and reused by every later probe, so it is warmed here under
// its own generous timeout rather than hidden inside a probe.
const PROGRAM_WARMUP_TIMEOUT_MS = 180_000;

const eslint = new ESLint({
    overrideConfig: {
        files: ["**/*.ts"],
        languageOptions: {
            parserOptions: { projectService: { allowDefaultProject: [ENGINE_PROBE] } },
        },
    },
});

/** Lints a snippet as engine source and returns its reported messages. */
async function lintAsEngineSource(code: string) {
    const [result] = await eslint.lintText(code, { filePath: ENGINE_PROBE });
    return result.messages;
}

describe("lint trap configuration", () => {
    it("enables all traps for engine source", async () => {
        const config = await eslint.calculateConfigForFile(
            "packages/engine/src/CharacterMovement.ts",
        );
        expect(config!.rules!["@typescript-eslint/no-floating-promises"]?.[0]).toBe(2);
        expect(config!.rules!["no-restricted-imports"]?.[0]).toBe(2);
        expect(config!.rules!["no-await-in-loop"]?.[0]).toBe(2);
    });

    it("scopes the import boundary to the engine only", async () => {
        const config = await eslint.calculateConfigForFile("src/main.ts");
        expect(config!.rules!["no-restricted-imports"]).toBeUndefined();
        // The floating-promise trap is repository-wide, not engine-only.
        expect(config!.rules!["@typescript-eslint/no-floating-promises"]?.[0]).toBe(2);
    });

    it("exempts test files from the await-in-loop guard", async () => {
        const config = await eslint.calculateConfigForFile(
            "packages/engine/tests/GameObject.test.ts",
        );
        // 0 === "off": the frame-stepping tests legitimately await sequentially.
        expect(config!.rules!["no-await-in-loop"]?.[0]).toBe(0);
    });
});

describe("lint traps bite", () => {
    // Build the shared program up front so no probe pays the cold start inside
    // its own (much smaller) timeout. Without this, the first probe times out
    // on a busy machine even though the rules themselves are instant.
    beforeAll(async () => {
        await lintAsEngineSource("export const probe = 1;\n");
    }, PROGRAM_WARMUP_TIMEOUT_MS);

    it("flags a promise that is neither awaited, caught nor voided", async () => {
        const messages = await lintAsEngineSource(
            "async function run(): Promise<void> {}\nrun();\n",
        );
        expect(
            messages.some(
                (message) => message.ruleId === "@typescript-eslint/no-floating-promises",
            ),
        ).toBe(true);
    }, LINT_TIMEOUT_MS);

    it("flags an engine -> app src import", async () => {
        const messages = await lintAsEngineSource(
            'import { GameStage } from "../../../src/Stages/GameStage";\nexport const probe = GameStage;\n',
        );
        expect(
            messages.some((message) => message.ruleId === "no-restricted-imports"),
        ).toBe(true);
    }, LINT_TIMEOUT_MS);

    it("flags a serial await inside a loop", async () => {
        const messages = await lintAsEngineSource(
            "async function each(xs: string[]): Promise<void> {\n  for (const x of xs) {\n    await Promise.resolve(x);\n  }\n}\nvoid each([]);\n",
        );
        expect(
            messages.some((message) => message.ruleId === "no-await-in-loop"),
        ).toBe(true);
    }, LINT_TIMEOUT_MS);
});
