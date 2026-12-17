"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@meymatrix/supabase/client";
import ModeSwitcher from "./ModeSwitcher";

/**
 * Footer account bar — the eyes-only law's home for account and light
 * controls (never the axial nav row). Shows the signed-in seat (name +
 * role from meysaviour_profiles) or a log-in link, plus the mode switch.
 */
export default function AccountBar() {
  const router = useRouter();
  const [seat, setSeat] = useState<{ name: string; role: string } | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const client = getBrowserClient();
        const { data } = await client.auth.getUser();
        if (!alive) return;
        if (data.user) {
          const { data: profile } = await client
            .from("meysaviour_profiles")
            .select("display_name,role")
            .eq("user_id", data.user.id)
            .maybeSingle();
          if (alive) {
            setSeat({
              name: (profile?.display_name as string) || data.user.email || "Seat",
              role: (profile?.role as string) || "",
            });
          }
        }
      } catch {
        /* offline or anonymous — footer stays quiet */
      } finally {
        if (alive) setChecked(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function signOut() {
    const client = getBrowserClient();
    await client.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="m-0 text-sm opacity-70">
        MeySaviour — superhero disaster aid. Relief is the proof; the open ledger is the record.
      </p>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        {seat ? (
          <>
            <span className="opacity-80">
              {seat.name}
              {seat.role ? <span className="opacity-60"> · {seat.role}</span> : null}
            </span>
            <button
              type="button"
              onClick={() => void signOut()}
              className="border px-3 py-1.5 font-mono text-[0.72rem] font-bold tracking-[0.1em] uppercase"
              style={{ borderColor: "var(--mey-line-strong)", borderRadius: "0.375rem", background: "var(--mey-surface)" }}
            >
              Sign out
            </button>
          </>
        ) : checked ? (
          <Link href="/login" className="underline underline-offset-4">
            Coordinator / responder log in
          </Link>
        ) : null}
        <ModeSwitcher />
      </div>
    </div>
  );
}
