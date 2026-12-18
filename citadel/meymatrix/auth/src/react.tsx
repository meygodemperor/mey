/**
 * Client session hook — `getUser` seed plus a live auth-state listener.
 * Import from `@meymatrix/auth/react` (client components only). The
 * listener is authoritative after mount: sign-in, sign-out and token
 * refresh all land through `onAuthStateChange`, so `signOut` below just
 * calls the shared client helper and lets the listener clear state.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { signOut as signOutHelper } from "./client";

export interface MeySessionState {
  /** The validated user (`auth.getUser()`), or null when signed out. */
  user: User | null;
  /** The live session from the auth-state listener, or null. */
  session: Session | null;
  /** True until the first getUser / auth-state resolution lands. */
  loading: boolean;
}

export function useMeySession(): MeySessionState & {
  signOut: () => Promise<void>;
} {
  const [state, setState] = useState<MeySessionState>({
    user: null,
    session: null,
    loading: true,
  });

  useEffect(() => {
    let alive = true;
    const client = getBrowserClient();
    void client.auth
      .getUser()
      .then(({ data }) => {
        if (alive) setState((s) => ({ ...s, user: data.user, loading: false }));
      })
      .catch(() => {
        if (alive) setState((s) => ({ ...s, loading: false }));
      });
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (alive) {
        setState({ user: session?.user ?? null, session, loading: false });
      }
    });
    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    await signOutHelper();
    // The auth-state listener clears user/session on SIGNED_OUT; set
    // loading explicitly in case the event raced the await.
    setState((s) => ({ ...s, user: null, session: null, loading: false }));
  }, []);

  return { ...state, signOut };
}

/**
 * Official multicolour Google "G" mark (Google brand asset paths,
 * viewBox 24). The standard sign-in affordance: pair with the label
 * "Continue with Google" inside the app's themed button so every
 * app's Google entry looks identical in structure, themed in colour.
 */
export function MeyGoogleIcon({
  size = 18,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}
