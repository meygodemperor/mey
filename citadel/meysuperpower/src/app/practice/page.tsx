import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyCard } from "@meymatrix/ui";
import { requireSeat, loadLearnerState } from "@/lib/server-data";
import DrillSession from "@/components/DrillSession";
import AcademyTabs from "@/components/seat/AcademyTabs";

export const metadata: Metadata = {
  title: "Drills",
  description: "Spaced-revisit drills — due exercises on the ladder.",
  robots: { index: false, follow: true },
};

export default async function PracticePage() {
  const { client, user } = await requireSeat();
  const state = await loadLearnerState(client, user.id);

  return (
    <main>
      <div className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
        <AcademyTabs />
      </div>
      {state.dueReviews.length > 0 ? (
        <DrillSession exercises={state.dueReviews.map((r) => r.exercise)} doneHref="/dashboard" />
      ) : (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-8 pb-8 sm:px-6 sm:pt-36">
          <MeyCard>
            <div className="flex flex-col items-start gap-3">
              <h1 style={{ fontFamily: "var(--mey-font-heading)", fontSize: "1.8rem", margin: 0 }}>
                No drills due
              </h1>
              <p className="m-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                The queue is clear. Correct answers climb the ladder (1, 3, 7, 16, 35 days); a miss
                revisits in minutes. Finish a lesson and its exercises join the queue here.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link href="/dashboard">
                  <MeyButton>My learning</MeyButton>
                </Link>
                <Link href="/courses">
                  <MeyButton variant="outline">Catalogue</MeyButton>
                </Link>
              </div>
            </div>
          </MeyCard>
        </div>
      )}
    </main>
  );
}
