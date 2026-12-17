import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import { requireSeat, loadCatalogue, loadLearnerState } from "@/lib/server-data";
import { RANK_LADDER, rankTierFor, nextRankTier } from "@/lib/ranks";
import AcademyTabs from "@/components/seat/AcademyTabs";
import MintButton from "@/components/MintButton";

export const metadata: Metadata = {
  title: "Rank & certificates",
  description: "Your derived rank, ladder, and minted credentials with public verification codes.",
  robots: { index: false, follow: true },
};

export default async function CertificatesPage() {
  const { client, user } = await requireSeat();
  const [catalogue, state] = await Promise.all([
    loadCatalogue(client),
    loadLearnerState(client, user.id),
  ]);
  const { data: certs } = await client
    .from("meysuperpower_certificates")
    .select("id,course_id,code,storage_path,issued_at")
    .eq("user_id", user.id)
    .order("issued_at", { ascending: false });

  const summary = state.summary;
  const lessonsDone = summary?.lessons_done ?? 0;
  const coursesDone = summary?.courses_done ?? 0;
  const tier = rankTierFor(lessonsDone, coursesDone);
  const next = nextRankTier(lessonsDone, coursesDone);
  const certByCourse = new Map((certs ?? []).map((c) => [c.course_id as string, c]));

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-8 pb-8 sm:px-6 sm:pt-36">
      <AcademyTabs />
      <header className="flex flex-col gap-2">
        <p className="font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)", margin: 0 }}>
          Rank · derived, never awarded by hand
        </p>
        <h1 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "clamp(1.9rem,5vw,3rem)", lineHeight: 1.05, margin: 0 }}>
          {tier.label}
        </h1>
        <p style={{ color: "var(--mey-text-muted)", margin: 0 }}>
          {lessonsDone} lessons done · {coursesDone} courses complete · {summary?.xp ?? 0} XP
          {next
            ? ` — next rank ${next.label} at ${next.minLessons} lessons${next.minCourses > 0 ? ` + ${next.minCourses} course` : ""}.`
            : " — top of the ladder."}
        </p>
      </header>

      <section aria-label="Your credentials" className="flex flex-col gap-4">
        <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.5rem", margin: 0 }}>Credentials</h2>
        {(certs ?? []).length === 0 ? (
          <MeyCard>
            <div className="flex flex-col gap-3">
              <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                No credential minted yet. Finish every lesson in a course — the mint happens
                automatically on your final graded attempt, or press mint below once complete.
                Each credential is a file in the bucket with a public verification code.
              </p>
              <div className="flex flex-wrap gap-2">
                {catalogue.courses
                  .filter((c) => state.enrolledCourseIds.includes(c.id))
                  .map((c) => <MintButton key={c.id} courseId={c.id} />)}
              </div>
            </div>
          </MeyCard>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(certs ?? []).map((cert) => {
              const course = catalogue.courses.find((c) => c.id === cert.course_id);
              const fileUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/meysuperpower-certificates/${cert.storage_path as string}`;
              return (
                <MeyCard key={cert.id as string}>
                  <div className="flex flex-col gap-2">
                    <p className="m-0 font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
                      {course?.title ?? cert.course_id as string}
                    </p>
                    <p className="m-0 font-mono text-lg font-bold">{cert.code as string}</p>
                    <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                      Issued{" "}
                      {new Date(cert.issued_at as string).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/verify/${cert.code as string}`}>
                        <MeyButton size="sm">Public verify page</MeyButton>
                      </Link>
                      <a
                        href={fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-xs underline underline-offset-4"
                        style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}
                      >
                        credential file (bucket)
                      </a>
                    </div>
                  </div>
                </MeyCard>
              );
            })}
          </div>
        )}
        {(certs ?? []).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {catalogue.courses
              .filter((c) => state.enrolledCourseIds.includes(c.id) && !certByCourse.has(c.id))
              .map((c) => <MintButton key={c.id} courseId={c.id} />)}
          </div>
        )}
      </section>

      <section aria-label="Rank ladder" className="flex flex-col gap-4">
        <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.5rem", margin: 0 }}>The ladder</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RANK_LADDER.map((t) => {
            const reached = lessonsDone >= t.minLessons && coursesDone >= t.minCourses;
            return (
              <MeyCard key={t.label}>
                <div className="flex flex-col gap-1.5" style={{ opacity: reached ? 1 : 0.62 }}>
                  <p className="m-0 font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
                    {reached ? "✓ reached · " : ""}
                    {t.minLessons} lessons{t.minCourses > 0 ? ` · ${t.minCourses} course` : ""}
                  </p>
                  <h3 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.2rem", margin: 0 }}>{t.label}</h3>
                  <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                    {t.blurb}
                  </p>
                </div>
              </MeyCard>
            );
          })}
        </div>
      </section>
    </main>
  );
}
