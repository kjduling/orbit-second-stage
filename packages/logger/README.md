# @orbit-second-stage/logger

Small, dependency-free console logger with configurable levels and timestamp
formats.

It is a leaf package: it imports nothing from `@orbit-second-stage/*` and nothing from a
renderer. Both the engine and the game depend on it, and it runs unchanged in
the browser and under plain Node.

## Usage

```ts
import { Logger, LogLevel, LogTimestampFormat } from "@orbit-second-stage/logger";

Logger.setLogLevel(LogLevel.DEBUG);
Logger.setTimestampFormat(LogTimestampFormat.ISO);
Logger.info("Application started");
```

## Production mode

The logger does not detect the environment itself — it may run under plain Node
or in a browser, so a bundler-only global such as `import.meta.env` is unsafe.
The host declares its mode explicitly:

```ts
Logger.setProduction(true);
```

When production is on, the development-only methods (`info`, `debug`, `trace`,
`time`, `group`, `dir`, `table`) are suppressed. `error` and `warn` still log,
and `clear()` still clears.

## Layout

- `src/Logger.ts` — the `Logger` class and its `LogLevel` / `LogTimestampFormat` enums.
- `src/index.ts` — the public barrel.
- `tests/` — Vitest specs.

## Scripts

- `npm run check -w @orbit-second-stage/logger` — type-check only.
- `npm run test:run -w @orbit-second-stage/logger` — run the tests once.
- `npm run build -w @orbit-second-stage/logger` — emit `dist/` (JS + declarations).
