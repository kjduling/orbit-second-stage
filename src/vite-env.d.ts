/// <reference types="vite/client" />

// Pulls in Vite's ambient declarations for `import.meta.env` (DEV, PROD, MODE,
// BASE_URL, ...) plus the asset/`?raw` module shims. tsconfig.json lists
// `"types": ["node"]`, which stops TypeScript from auto-loading ambient
// packages, so this reference is what makes the Vite globals resolve in the
// app code under src/. The @orbit-second-stage/engine and @orbit-second-stage/logger packages deliberately
// do not include it: they also run under plain Node, where `import.meta.env`
// does not exist.
