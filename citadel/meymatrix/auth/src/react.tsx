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
