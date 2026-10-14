"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { getMeyBrowserClient } from "./client";
import { MEY_AUTH_CALLBACK } from "./constants";
import type { MeyAuthResult, MeyAuthState, MeyUser } from "./types";

function toMeyUser(user: User | null): MeyUser | null {
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const displayName =
    (meta.display_name as string | undefined) ??
    (meta.full_name as string | undefined) ??
    (meta.name as string | undefined) ??
    null;
  const avatarUrl =
    (meta.avatar_url as string | undefined) ??
    (meta.picture as string | undefined) ??
    null;
  return {
    id: user.id,
    email: user.email ?? null,
    displayName,
    avatarUrl,
  };
}

function callbackUrl(next: string): string {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}${MEY_AUTH_CALLBACK}?next=${encodeURIComponent(next)}`;
}

export interface MeyAuthContextValue extends MeyAuthState {
  signInWithGoogle(next?: string): Promise<MeyAuthResult>;
  signInWithPassword(email: string, password: string): Promise<MeyAuthResult>;
  signUpWithPassword(email: string, password: string): Promise<MeyAuthResult>;
  signOut(): Promise<void>;
}

const MeyAuthContext = createContext<MeyAuthContextValue | null>(null);

/** Provides the current Mey identity to the component tree. */
export function MeyAuthProvider({
  children,
  nextAfterLogin,
}: {
  children: ReactNode;
  nextAfterLogin?: string;
}) {
  const [user, setUser] = useState<MeyUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getMeyBrowserClient();
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setUser(toMeyUser(data.session?.user ?? null));
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(toMeyUser(session?.user ?? null));
      setLoading(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const next = nextAfterLogin ?? "/";

  const signInWithGoogle = useCallback(
    async (target?: string): Promise<MeyAuthResult> => {
      const { error } = await getMeyBrowserClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl(target ?? next) },
      });
      return { error: error?.message ?? null };
    },
    [next],
  );

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<MeyAuthResult> => {
      const { error } = await getMeyBrowserClient().auth.signInWithPassword({
        email,
        password,
      });
      return { error: error?.message ?? null };
    },
    [],
  );

  const signUpWithPassword = useCallback(
    async (email: string, password: string): Promise<MeyAuthResult> => {
      const { error } = await getMeyBrowserClient().auth.signUp({
        email,
        password,
        options: { emailRedirectTo: callbackUrl(next) },
      });
      return { error: error?.message ?? null };
    },
    [next],
  );

  const signOut = useCallback(async () => {
    await getMeyBrowserClient().auth.signOut();
  }, []);

  const value = useMemo<MeyAuthContextValue>(
    () => ({
      user,
      loading,
      signInWithGoogle,
      signInWithPassword,
      signUpWithPassword,
      signOut,
    }),
    [user, loading, signInWithGoogle, signInWithPassword, signUpWithPassword, signOut],
  );

  return <MeyAuthContext.Provider value={value}>{children}</MeyAuthContext.Provider>;
}

/** Read the current Mey identity. Must be used under `MeyAuthProvider`. */
export function useMeyAuth(): MeyAuthContextValue {
  const ctx = useContext(MeyAuthContext);
  if (!ctx) {
    throw new Error("useMeyAuth must be used within a <MeyAuthProvider>.");
  }
  return ctx;
}
