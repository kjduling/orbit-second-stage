// The logger package's public entry point.
//
// Consumers import from "@orbit-second-stage/logger" and never from a deep path inside src/:
// the package.json "exports" map exposes only this entry. The barrel holds no
// logic, so the public API is exactly what is re-exported here.
//
// Relative imports carry explicit ".js" extensions because the package ships as
// plain Node ESM (module: "NodeNext"), which needs them on relative specifiers.
// tsc and Vite both resolve them back to the TypeScript sources.

export * from './Logger.js';
