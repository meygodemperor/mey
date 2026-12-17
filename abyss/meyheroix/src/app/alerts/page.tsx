import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MeyEye } from "@meymatrix/ui";
import MarkReadButton from "@/components/MarkReadButton";
import RealtimeRefresh from "@/components/RealtimeRefresh";
import { formatDateShort } from "@/lib/format";
import { getMyHero, getNotifications } from "@/lib/server-data";

export const metadata: Metadata = {
  title: "Alerts",
  description: "Supports, inspired sparks and challenge milestones — streamed live to your Hero Card.",
  alternates: { canonical: "/alerts" },
  robots: { index: false, follow: true },
};

/** Notifications — supports and challenge progress write here, live. */
export default async function AlertsPage() {
  const myHero = await getMyHero();
  if (!myHero) redirect("/login?next=/alerts");
  const notes = await getNotifications(myHero.id);
  const unread = notes.filter((n) => !n.is_read).length;

  return (
    <main className="mx-auto max-w-3xl px-4 pt-8 pb-16 sm:px-6">
      <RealtimeRefresh
        tables={["meyheroix_notifications"]}
        filter={`hero_id=eq.${myHero.id}`}
      />
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="m-0 font-mono text-[0.72rem] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--mey-accent2)" }}>
            Alerts
          </p>
          <h1 className="hx-headline m-0 mt-2 text-4xl" style={{ color: "var(--mey-text)" }}>
            The buzz on your deeds
          </h1>
          <p className="mt-2" style={{ color: "var(--mey-text-muted)" }}>
            {unread > 0 ? `${unread} unread — minted moments, below.` : "All caught up. Go make a deed worth buzzing about."}
          </p>
        </div>
        {unread > 0 && <MarkReadButton />}
      </header>

      <section className="mt-8 flex flex-col gap-3" aria-label="Notifications">
        {notes.map((n) => (
          <article
            key={n.id}
            className="flex items-start gap-4 rounded-[18px] border-2 p-4"
            style={{
              background: "var(--mey-surface)",
              color: "var(--mey-text)",
              borderColor: n.is_read ? "var(--mey-line)" : "var(--mey-accent)",
              boxShadow: n.is_read ? "none" : "4px 4px 0 rgba(245,163,0,0.85)",
            }}
          >
            <MeyEye element="burst" size={40} emblem crop className="mt-1 shrink-0" />
            <div className="min-w-0 flex-1">
              <h2 className="m-0 text-lg leading-tight font-bold uppercase" style={{ fontFamily: "var(--mey-font-heading)" }}>
                {n.title}
              </h2>
              <p className="mt-1 mb-0 text-sm" style={{ color: "var(--mey-text-muted)" }}>{n.body}</p>
              <p className="mt-2 mb-0 font-mono text-[0.65rem] tracking-widest uppercase" style={{ color: "var(--mey-text-muted)" }}>
                {formatDateShort(n.created_at)} · {n.kind}
                {!n.is_read && <span style={{ color: "var(--mey-accent2)" }}> · new</span>}
              </p>
            </div>
          </article>
        ))}
        {notes.length === 0 && (
          <p className="hx-panel p-6 text-center" style={{ color: "var(--mey-text-muted)" }}>
            Quiet on the Heroix front. Support a deed or bank an objective and the buzz begins.
          </p>
        )}
      </section>
    </main>
  );
}
