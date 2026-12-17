import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import DemoSignIn from "@/components/DemoSignIn";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "MeyGalaxy — Von Neumann Probe Research",
  description: SITE.description,
  alternates: { canonical: "/" },
};

const SEATS = [
  { href: "/worlds", title: "Worlds", line: "Dossier library — JPL SBDB snapshots, labelled per row." },
  { href: "/probes", title: "Probes", line: "Design studio — derived budgets, revisions, offline edits." },
  { href: "/simulate", title: "Simulate", line: "Deterministic ticks — simulation, never telemetry." },
  { href: "/missions", title: "Missions", line: "Plans — probe → target chains, derived readiness." },
  { href: "/research", title: "Research", line: "Team log — audits, derivations, questions." },
] as const;

export default async function Home() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.auth.getUser();
  const signedIn = Boolean(data.user);

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 pb-16 pt-8 sm:px-6 sm:pt-[8.5rem]">
      <MeyPageHeader
        kicker="Tree enterprise · Frontier layer · Superplanetary Enhancements"
        title="Machines that seed worlds."
        description={
          <p>
            MeyGalaxy builds von Neumann probes: machines that can copy themselves — land, mine,
            refine and build, seeding a dead world with the industry it needs before a single human
            arrives. Terraforming is what a self-replicating machine does when you point it at a
            planet and give it a century. The founding round is the probe research team; this seat
            is their bench.
          </p>
        }
        actions={
          signedIn ? (
            <MeyButton href="/dashboard">Enter the dashboard</MeyButton>
          ) : (
            <MeyButton href="/login?next=/dashboard">Log in to the seats</MeyButton>
          )
        }
      />

      <section aria-label="Explore without an account" className="grid gap-4 lg:grid-cols-2">
        <MeyCard>
          <h2 className="m-0 text-lg font-bold">One-tap demo seats</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Two seeded accounts on the shared Mey project — the researcher who owns Seedling-1 and
            the reviewer who audits it. No typing, no inbox.
          </p>
          <div className="mt-4">
            <Suspense>
              <DemoSignIn next="/dashboard" />
            </Suspense>
          </div>
          <p className="mt-3 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            demo password: galaxy-hero-66 (shared by design)
          </p>
        </MeyCard>
        <MeyCard>
          <h2 className="m-0 text-lg font-bold">Honest data, labelled simulation</h2>
          <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Target dossiers are a NASA JPL Small-Body Database snapshot fetched 2026-12-17 —
            api.le-systeme-solaire.net was probed first and answers HTTP 401 without an API key, so
            it was not used and nothing was invented. Simulation ticks are computed from design
            budgets and dossiers, are replay-identical, and are labelled simulation everywhere.
          </p>
          <p className="mt-3 text-sm" style={{ color: "var(--mey-text-muted)" }}>
            Seedling-1 rev2 → Psyche is the seeded worked example: a metal-rich target, an ordered
            mine → refine → replicate → seed chain, and budgets derived from a user-built parts list.
          </p>
        </MeyCard>
      </section>

      <section aria-label="Seats" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SEATS.map((s) => (
          <MeyCard key={s.href}>
            <h2 className="m-0 text-lg font-bold">
              <Link href={signedIn ? s.href : `/login?next=${s.href}`} className="underline-offset-4 hover:underline">
                {s.title}
              </Link>
            </h2>
            <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {s.line}
            </p>
          </MeyCard>
        ))}
      </section>
    </main>
  );
}
