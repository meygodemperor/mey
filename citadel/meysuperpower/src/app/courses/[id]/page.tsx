import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MeyButton, MeyCard, MeyPageHeader } from "@meymatrix/ui";
import {
  optionalSeat,
  loadCatalogue,
  loadLearnerState,
  lessonUnlockStates,
} from "@/lib/server-data";
import EnrolButton from "@/components/EnrolButton";
import MintButton from "@/components/MintButton";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { client } = await optionalSeat();
  const { data } = await client
    .from("meysuperpower_courses")
    .select("title,blurb")
    .eq("id", id)
    .maybeSingle();
  return {
    title: data?.title ?? "Course",
    description: data?.blurb ?? undefined,
    alternates: { canonical: `/courses/${id}` },
  };
}

export default async function CoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { client, user } = await optionalSeat();
  const catalogue = await loadCatalogue(client);
  const course = catalogue.courses.find((c) => c.id === id);
  if (!course) notFound();

  const state = user ? await loadLearnerState(client, user.id) : null;
  const enrolled = state?.enrolledCourseIds.includes(course.id) ?? false;
  const states = state
    ? lessonUnlockStates(catalogue, course.id, state.progress)
    : new Map<string, { complete: boolean; unlocked: boolean }>();

  const { data: instructor } = await client
    .from("meysuperpower_profiles")
    .select("display_name")
    .eq("id", course.instructor_id ?? "")
    .maybeSingle();

  const { data: cert } = user
    ? await client
        .from("meysuperpower_certificates")
        .select("code")
        .eq("user_id", user.id)
        .eq("course_id", course.id)
        .maybeSingle()
    : { data: null };

  const modules = catalogue.modules
    .filter((m) => m.course_id === course.id)
    .sort((a, b) => a.sort - b.sort);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 pt-10 pb-10 sm:px-6 sm:pt-36">
      <MeyPageHeader
        kicker={`${course.level} · free enrolment`}
        title={course.title}
        description={<p>{course.blurb}</p>}
      />

      <MeyCard>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="m-0 font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
              Instructor
            </p>
            <p className="m-0 font-semibold">{instructor?.display_name ?? "MeySuperpower faculty"}</p>
            <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              {enrolled
                ? "You are enrolled — lessons unlock in sequence as you complete them."
                : "Enrolment is free in this founding round. No payments, no secrets — enrol and start."}
            </p>
          </div>
          {!user ? (
            <Link href={`/login?next=/courses/${course.id}`}>
              <MeyButton>Log in to enrol</MeyButton>
            </Link>
          ) : enrolled ? (
            cert?.code ? (
              <Link href="/certificates">
                <MeyButton variant="outline">Credential minted — view it</MeyButton>
              </Link>
            ) : (
              <MintButton courseId={course.id} />
            )
          ) : (
            <EnrolButton courseId={course.id} />
          )}
        </div>
        {cert?.code ? (
          <p className="m-0 mt-3 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
            Credential code <strong style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>{cert.code}</strong> ·{" "}
            <Link href={`/verify/${cert.code}`} className="underline" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
              public verify page
            </Link>
          </p>
        ) : null}
      </MeyCard>

      {modules.map((mod) => {
        const lessons = catalogue.lessons
          .filter((l) => l.module_id === mod.id)
          .sort((a, b) => a.sort - b.sort);
        return (
          <section key={mod.id} aria-label={mod.title} className="flex flex-col gap-3">
            <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.5rem", margin: 0 }}>
              {mod.title}
            </h2>
            <div className="flex flex-col gap-3">
              {lessons.map((lesson) => {
                const st = states.get(lesson.id);
                const locked = !!user && enrolled && st && !st.unlocked;
                const canOpen = !!user && enrolled && st?.unlocked;
                return (
                  <MeyCard key={lesson.id}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-52 flex-1 flex-col gap-1">
                        <h3 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.15rem", margin: 0 }}>
                          {st?.complete ? "✓ " : locked ? "🔒 " : ""}
                          {lesson.title}
                        </h3>
                        <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                          {lesson.summary}
                        </p>
                      </div>
                      {canOpen ? (
                        <Link href={`/lessons/${lesson.id}`}>
                          <MeyButton size="sm" variant={st?.complete ? "outline" : "default"}>
                            {st?.complete ? "Revisit lesson" : "Study lesson"}
                          </MeyButton>
                        </Link>
                      ) : locked ? (
                        <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                          complete the lesson before
                        </span>
                      ) : (
                        <span className="font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
                          enrol to study
                        </span>
                      )}
                    </div>
                  </MeyCard>
                );
              })}
            </div>
          </section>
        );
      })}
    </main>
  );
}
