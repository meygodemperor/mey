/**
 * Auth types shared across the Mey ecosystem.
 *
 * This is the canonical identity shape — not the full Supabase `User`,
 * just what every app actually needs to render and authorise.
 */

/** Minimal user identity, available to every Mey app. */
export interface MeyUser {
  id: string;
  email: string | null;
  displayName: string | null;
  avatarUrl: string | null;
}

/** Shape returned by the auth context / hooks. */
export interface MeyAuthState {
  /** The authenticated user, or null when logged out. */
  user: MeyUser | null;
  /** True while the initial session is being resolved. */
  loading: boolean;
}

/** Result of an auth mutation. */
export interface MeyAuthResult {
  error: string | null;
}
