/**
 * Client-safe account surface. This module is the package root
 * (`@meymatrix/auth`). Server-only session helpers live in
 * `@meymatrix/auth/server` and are never re-exported here, so a root import
 * can never pull server code into a client bundle.
 */
export * from "./client";
