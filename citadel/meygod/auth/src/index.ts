/**
 * `@meygod/auth` — the shared Mey auth layer.
 *
 * This barrel is client-safe: it exports types, constants, the browser
 * client, and the React auth context. Server and middleware entry points
 * live behind their own subpaths so `next/headers` never lands in a
 * client bundle:
 *
 *   @meygod/auth/server   → createMeyServerClient()
 *   @meygod/auth/proxy    → meyProxy()
 */

export { MEY_AUTH, MEY_AUTH_CALLBACK, authCookieDomain } from "./constants";
export type { MeyUser, MeyAuthState, MeyAuthResult } from "./types";
export {
  createMeyBrowserClient,
  getMeyBrowserClient,
  type MeySupabaseClient,
} from "./client";
export {
  MeyAuthProvider,
  useMeyAuth,
  type MeyAuthContextValue,
} from "./context";
export { MeyAuthDialog, type MeyAuthDialogProps } from "./components/MeyAuthDialog";
export {
  MeyAuthGateProvider,
  useMeyAuthGate,
  type MeyAuthGateValue,
} from "./components/MeyAuthGate";
