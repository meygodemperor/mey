import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { loadCatalogue } from "@/lib/server-data";
import { RANK_LADDER } from "@/lib/ranks";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: SITE.title,
  description: SITE.description,
  alternates: { canonical: "/" },
};

/**
 * Landing — the pitch in public: strength found, trained, ranked.
 * Catalogue preview reads the live published courses (public-read RLS).
 */
export default async function HomePage() {
  const client = await createServerSupabaseClient();
  const catalogue = await loadCatalogue(client);
  const lessonCount = new Map<string, number>();
  for (const l of catalogue.lessons) {
    lessonCount.set(l.course_id, (lessonCount.get(l.course_id) ?? 0) + 1);
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-10 pb-10 sm:px-6 sm:pt-36">
      <MeyPageHeader
        kicker="Transform · Lightning"
        title={
          <>
            Not every superpower glows.{" "}
            <span className="charge-gradient">Some are a discipline.</span>
          </>
        }
        description={
          <p>
            MeySuperpower finds the strength already inside a person, trains it into something
            deployable, and gives it a rank the world can recognise. The body catches up later.
            The person starts now — first the human, then the enhancement.
          </p>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <Link href="/courses">
          <MeyButton size="lg">Browse the catalogue</MeyButton>
        </Link>
        <Link href="/login?next=/dashboard">
          <MeyButton size="lg" variant="outline">
            Enter your seat
          </MeyButton>
        </Link>
        <Link href="/verify" className="text-sm underline underline-offset-4" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
          Verify a credential
        </Link>
      </div>

      <section aria-label="Starter catalogue" className="flex flex-col gap-4">
        <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.6rem", margin: 0 }}>
          The founding catalogue
        </h2>
        <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Instructor-authored courses, free to enrol. Lessons unlock in sequence; every exercise is
          graded on the server; finishing a course mints a verifiable credential.
        </p>
        <div className="grid gap-4 md:grid-cols-2">
          {catalogue.courses.map((course) => (
            <Link key={course.id} href={`/courses/${course.id}`} className="block">
              <MeyCard interactive>
                <div className="flex flex-col gap-2">
                  <p className="m-0 font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
                    {course.level} · {lessonCount.get(course.id) ?? 0} lessons · free enrolment
                  </p>
                  <h3 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.35rem", margin: 0 }}>
                    {course.title}
                  </h3>
                  <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                    {course.blurb}
                  </p>
                </div>
              </MeyCard>
            </Link>
          ))}
        </div>
      </section>

      <section aria-label="Rank ladder" className="flex flex-col gap-4">
        <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.6rem", margin: 0 }}>
          Rank you can prove
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RANK_LADDER.map((tier) => (
            <MeyCard key={tier.label}>
              <div className="flex flex-col gap-1.5">
                <p className="m-0 font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
                  {tier.minLessons} lessons{tier.minCourses > 0 ? ` · ${tier.minCourses} course` : ""}
                </p>
                <h3 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.2rem", margin: 0 }}>
                  {tier.label}
                </h3>
                <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  {tier.blurb}
                </p>
              </div>
            </MeyCard>
          ))}
        </div>
        <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
          Rank is derived from completions on the server — never bought, never hand-awarded.
          Finishing a course mints a credential with a public verification code.
        </p>
      </section>
    </main>
  );
}
