import type { Metadata } from "next";
import Link from "next/link";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { optionalSeat, loadCatalogue, loadLearnerState } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Catalogue",
  description: "MeySuperpower courses — free enrolment, sequential lessons, server-graded exercises, verifiable credentials.",
  alternates: { canonical: "/courses" },
};

export default async function CoursesPage() {
  const { client, user } = await optionalSeat();
  const catalogue = await loadCatalogue(client);
  const enrolled = user ? (await loadLearnerState(client, user.id)).enrolledCourseIds : [];
  const lessonCount = new Map<string, number>();
  const moduleCount = new Map<string, number>();
  for (const l of catalogue.lessons) lessonCount.set(l.course_id, (lessonCount.get(l.course_id) ?? 0) + 1);
  for (const m of catalogue.modules) moduleCount.set(m.course_id, (moduleCount.get(m.course_id) ?? 0) + 1);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pt-10 pb-10 sm:px-6 sm:pt-36">
      <MeyPageHeader
        kicker="Catalogue"
        title="Train what is already inside you"
        description={
          <p>
            Instructor-authored courses. Enrolment is free and stated plainly — no payments in this
            founding round. Lessons unlock in sequence; exercises are graded on the server; a
            finished course mints a credential anyone can verify.
          </p>
        }
      />
      <div className="grid gap-4 md:grid-cols-2">
        {catalogue.courses.map((course) => (
          <Link key={course.id} href={`/courses/${course.id}`} className="block">
            <MeyCard interactive>
              <div className="flex flex-col gap-2">
                <p className="m-0 font-mono text-xs tracking-[0.18em] uppercase" style={{ color: "color-mix(in srgb, var(--mey-accent) 45%, var(--mey-text))" }}>
                  {course.level} · {moduleCount.get(course.id) ?? 0} modules · {lessonCount.get(course.id) ?? 0} lessons
                  {enrolled.includes(course.id) ? " · enrolled" : ""}
                </p>
                <h2 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.4rem", margin: 0 }}>
                  {course.title}
                </h2>
                <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                  {course.blurb}
                </p>
              </div>
            </MeyCard>
          </Link>
        ))}
      </div>
    </main>
  );
}
