import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import { requireSeat } from "@/lib/server-data";
import AcademyTabs from "@/components/seat/AcademyTabs";

export const metadata: Metadata = {
  title: "The academy mandala",
  description: "Pick a seat on the lightning mandala — learning, courses, drills, rank, cohort.",
  robots: { index: false, follow: true },
};

/**
 * The mandala selector page — the one place the lightning mandala
 * opens expanded. Everywhere else the seats ride as the minimized
 * card; picking an eye always navigates.
 */
export default async function AcademyPage() {
  const { profile } = await requireSeat();
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 pt-10 pb-10 sm:px-6 sm:pt-36">
      <header className="flex flex-col gap-2 text-center">
        <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)", margin: 0 }}>
          MeySuperpower · {profile.display_name}
        </p>
        <h1 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "clamp(1.9rem,5vw,3rem)", lineHeight: 1.05, margin: 0 }}>
          Choose your seat
        </h1>
        <p style={{ color: "var(--mey-text-muted)", margin: 0 }}>
          The bolt enthrones the academy. Pick an eye — it opens its page.
        </p>
      </header>

      <div className="relative min-h-[36rem]">
        <AcademyTabs />
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Link href="/dashboard">
          <MeyButton variant="outline">Straight to my learning</MeyButton>
        </Link>
        <Link href="/courses">
          <MeyButton variant="outline">Catalogue</MeyButton>
        </Link>
      </div>

      <MeyCard>
        <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Seats: <strong style={{ color: "var(--mey-text)" }}>Learning</strong> (your charge, rank and
          due drills) · <strong style={{ color: "var(--mey-text)" }}>Courses</strong> (the catalogue) ·{" "}
          <strong style={{ color: "var(--mey-text)" }}>Drills</strong> (spaced revisits) ·{" "}
          <strong style={{ color: "var(--mey-text)" }}>Rank</strong> (ladder &amp; credentials) ·{" "}
          <strong style={{ color: "var(--mey-text)" }}>Cohort</strong> (roster &amp; live activity).
        </p>
      </MeyCard>
    </main>
  );
}
