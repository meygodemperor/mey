"use client";

import { useEffect, useState } from "react";
import { MeyCard, MeyButton } from "@meygod/core";
import { useMeyAuth } from "@meygod/auth/context";
import { useMeyAuthGate } from "@meygod/auth/gate";
import { getMeyBrowserClient } from "@meygod/auth/client";

type GateState = "loading" | "anonymous" | "denied" | "admin";

/**
 * MeyAdminGate — admin wall for the MeyStream console. Login first (via the
 * Mey auth dialog), then the meystream_admins allowlist decides. RLS on the
 * tables is the real guard; this is the door sign.
 */
export function MeyAdminGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useMeyAuth();
  const { openAuth } = useMeyAuthGate();
  const [state, setState] = useState<GateState>("loading");

  useEffect(() => {
    if (loading) {
      setState("loading");
      return;
    }
    if (!user) {
      setState("anonymous");
      return;
    }
    let cancelled = false;
    void getMeyBrowserClient()
      .from("meystream_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setState(data ? "admin" : "denied");
      });
    return () => {
      cancelled = true;
    };
  }, [user, loading]);

  if (state === "loading") {
    return (
      <MeyCard brand="meygod">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em]">Checking the guest list…</p>
      </MeyCard>
    );
  }

  if (state === "anonymous") {
    return (
      <MeyCard brand="meygod" className="flex flex-col items-center gap-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em]">
          The console answers only to the cult — sign in
        </p>
        <MeyButton brand="meygod" onClick={openAuth}>
          Sign in
        </MeyButton>
      </MeyCard>
    );
  }

  if (state === "denied") {
    return (
      <MeyCard brand="meygod">
        <p className="font-mono text-[11px] uppercase tracking-[0.25em]">
          {user?.email ?? "This account"} is not on the admin roll
        </p>
      </MeyCard>
    );
  }

  return <>{children}</>;
}
