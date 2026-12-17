import type { Metadata } from "next";
import { MeyCard, MeyPageHeader } from "@meymatrix/ui";
import { loadIncidents, loadReviews, requireSeatPage } from "@/lib/server-data";
import { formatDateShort } from "@/lib/format";
import { ReviewForm } from "@/components/ops";
import SeatTabs from "@/components/SeatTabs";

export const metadata: Metadata = {
  title: "Ops — after-action reviews",
  description: "After-action reviews per MeySaviour incident.",
  alternates: { canonical: "/dashboard/reviews" },
  robots: { index: false, follow: true },
};

export default async function ReviewsPage() {
  const { client } = await requireSeatPage();
  const [incidents, reviews] = await Promise.all([loadIncidents(client), loadReviews(client)]);
  const incById = new Map(incidents.map((i) => [i.id, i]));

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-16 pt-8 sm:pt-[8.5rem]">
      <SeatTabs />
      <MeyPageHeader
        kicker="Ops seat"
        title="After-action reviews"
        description={
          <p>
            Relief is the proof — the review is how the next response gets faster. File one per
            incident when the work closes; reviews publish on the incident board.
          </p>
        }
      />

      <section aria-label="File a review" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">File a review</h2>
        <MeyCard>
          <ReviewForm incidents={incidents.map((i) => ({ id: i.id, code: i.code, title: i.title, status: i.status }))} />
        </MeyCard>
      </section>

      <section aria-label="Reviews on record" className="grid gap-4">
        <h2 className="m-0 text-xl font-bold">On record · {reviews.length}</h2>
        {reviews.length === 0 ? (
          <p className="m-0 opacity-80">No reviews filed yet.</p>
        ) : (
          <div className="grid gap-4">
            {reviews.map((r) => {
              const inc = incById.get(r.incident_id);
              return (
                <MeyCard key={r.id}>
                  <p className="m-0 font-mono text-[0.7rem] font-bold tracking-[0.14em] uppercase opacity-70">
                    {inc?.code ?? "incident"} · effectiveness {r.effectiveness}/5 · {formatDateShort(r.filed_at)}
                  </p>
                  <h3 className="mb-1 mt-1 text-base font-bold">{inc?.title ?? "Incident"}</h3>
                  <p className="m-0 text-sm">{r.summary}</p>
                  {r.lessons ? (
                    <p className="mb-0 mt-2 text-sm opacity-85">
                      <strong>Lessons:</strong> {r.lessons}
                    </p>
                  ) : null}
                  <p className="mb-0 mt-2 text-sm opacity-70">{r.author_label}</p>
                </MeyCard>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
