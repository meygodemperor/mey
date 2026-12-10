/**
 * Client-safe Supabase surface. This module is the package root
 * (`@meymatrix/supabase`). Server-only cookie/session code lives in
 * `@meymatrix/supabase/server`; realtime subscriptions are browser-safe and
 * re-exported here.
 */
export * from "./client";
export * from "./realtime";
