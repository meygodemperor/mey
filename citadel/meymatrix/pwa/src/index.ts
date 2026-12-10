/**
 * Client-safe PWA surface. This module is the package root
 * (`@meymatrix/pwa`). The Node-only web-push server lives in
 * `@meymatrix/pwa/push/server` and is never re-exported here. The raw
 * IndexedDB helpers are re-exported through `./sync` (which re-exports
 * `./db`), so `db` is not re-exported twice.
 */
export * from "./config";
export * from "./sync";
export * from "./react";
export * from "./push/client";
