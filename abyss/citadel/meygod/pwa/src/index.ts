/**
 * @meygod/pwa — the shared Mey PWA layer.
 *
 * One config-driven service worker (offline app shell + runtime caching), a
 * React registrar, a manifest helper, and a Next.js route factory — reused by
 * every Mey app instead of hand-rolling a `sw.js` per project.
 *
 * Usage in a Next App Router app:
 *   1. Serve the worker: `app/sw.js/route.ts` →
 *        `export const GET = createServiceWorkerRoute({ precache: ["/", ...] })`
 *   2. Register it: render `<PwaRegister />` once in the root layout.
 *   3. Add an offline document and include it in `precache`.
 */

export type { PwaConfig, RuntimeRule, RuntimeStrategy } from "./types";
export { normalizePwaConfig, createServiceWorkerSource, type NormalizedPwaConfig } from "./sw";
export { createServiceWorkerRoute } from "./route";
export { default as PwaRegister, type PwaRegisterProps } from "./PwaRegister";
export { createManifest, type PwaManifest, type PwaIcon } from "./manifest";
