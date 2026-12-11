import Link from "next/link";
import { MeyButton, MeyCard, MeyEye, MeyTable, MeyTag } from "@meymatrix/ui";
import {
  formatDay,
  formatHour,
  formatRand,
  formatWhen,
  getAnnouncements,
  getBays,
  getBookings,
  getCampaigns,
  getClasses,
  getContributions,
  getMembers,
  getTools,
  workshopToday,
} from "@/lib/data";
import { SITE } from "@/lib/site";

const eyebrowCls =
  "font-mono text-[0.7rem] font-bold tracking-[0.22em] uppercase";

export default async function HomePage() {
  const [announcements, bookings, tools, classes, campaigns, contributions, bays, members] =
    await Promise.all([
      getAnnouncements(),
      getBookings(),
      getTools(),
      getClasses(),
      getCampaigns(),
      getContributions(),
      getBays(),
      getMembers(),
    ]);

  const today = workshopToday();
  const bayName = new Map(bays.map((b) => [b.id, b.name]));
  const shortBay = (id: string) => (bayName.get(id) ?? id).replace(/^Bay ([A-E]) —.*$/, "Bay $1");

  const todaysBookings = bookings
    .filter((b) => b.booking_date === today)
    .sort((a, b) => a.start_hour - b.start_hour);
  const toolsOut = tools.filter((t) => t.status === "out");
  const toolsMaintenance = tools.filter((t) => t.status === "maintenance");
  const upcomingClasses = classes
    .filter((c) => new Date(c.starts_at).getTime() >= Date.now() - 1000 * 60 * 60)
    .slice(0, 3);
  const raisedBy = new Map<string, number>();
  for (const c of contributions) {
    raisedBy.set(c.campaign_id, (raisedBy.get(c.campaign_id) ?? 0) + c.amount_cents);
  }

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-14 px-6 pb-20">
      {/* Hero — the ember eye over the open workshop */}
      <section className="grid justify-items-center gap-6 pt-6 text-center sm:pt-10">
        <div className="ember-aura grid place-items-center p-10">
          <MeyEye element="ember" size={120} label="MeyEmber furnace eye" />
        </div>
        <p className={eyebrowCls} style={{ color: "var(--mey-accent)" }}>
          {SITE.name} · Community workshop &amp; tool library
        </p>
        <h1 className="font-heading max-w-4xl text-5xl leading-[1.02] font-semibold tracking-tight uppercase sm:text-7xl">
          Open benches. <span className="furnace-gradient">Borrowed tools.</span> Shared repairs.
        </h1>
        <p className="max-w-2xl text-lg" style={{ color: "var(--mey-text-muted)" }}>
          MeyEmber is the workshop the neighbourhood-share scheme grew into: five bays, a
          tool library that trusts you, classes that end with something fixed, and a
          repair fund the whole street chips into.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <MeyButton size="lg" href="/book">Book a workbench</MeyButton>
          <MeyButton size="lg" variant="secondary" href="/tools">Browse the tool library</MeyButton>
        </div>
        <p className="font-mono text-xs tracking-[0.14em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
          {toolsOut.length} tools out now · {bays.length} bays · {members.length} members · {toolsMaintenance.length} in for service
        </p>
      </section>

      {/* On today + noticeboard */}
      <section className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <MeyCard className="p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-heading text-2xl font-semibold uppercase">On today</h2>
            <p className="font-mono text-xs tracking-[0.12em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
              {formatDay(today)} · {todaysBookings.length} booking{todaysBookings.length === 1 ? "" : "s"}
            </p>
          </div>
          {todaysBookings.length ? (
            <div className="mt-4">
              <MeyTable
                caption="Workbench bookings today"
                columns={[
                  { key: "when", label: "When" },
                  { key: "bay", label: "Bay" },
                  { key: "member", label: "Member" },
                  { key: "project", label: "Project" },
                ]}
                rows={todaysBookings.map((b) => ({
                  when: `${formatHour(b.start_hour)} · ${b.hours}h`,
                  bay: shortBay(b.bay_id),
                  member: b.member_name,
                  project: b.project || "—",
                }))}
              />
            </div>
          ) : (
            <p className="mt-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
              No bookings yet today — the benches are yours for the asking.
            </p>
          )}
          <p className="mt-4">
            <Link href="/book" className="font-mono text-xs font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
              Reserve a bench →
            </Link>
          </p>
        </MeyCard>

        <MeyCard className="p-5">
          <h2 className="font-heading text-2xl font-semibold uppercase">Noticeboard</h2>
          <div className="mt-4 grid gap-4">
            {announcements.slice(0, 3).map((a) => (
              <article key={a.id} className="border-l-2 pl-4" style={{ borderColor: a.pinned ? "var(--mey-accent)" : "var(--mey-line-strong)" }}>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{a.title}</h3>
                  {a.pinned && <MeyTag>Pinned</MeyTag>}
                </div>
                <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>{a.body}</p>
              </article>
            ))}
            {!announcements.length && (
              <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>The board is bare. Suspiciously bare.</p>
            )}
          </div>
        </MeyCard>
      </section>

      {/* Tools out now */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-heading text-2xl font-semibold uppercase">Tools out now</h2>
          <Link href="/tools" className="font-mono text-xs font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Full library →
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {toolsOut.slice(0, 6).map((t) => (
            <MeyCard key={t.id} className="p-4">
              <p className="font-mono text-[0.65rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                {t.asset_code} · {shortBay(t.bay_id)}
              </p>
              <p className="font-heading mt-1 text-lg font-semibold">{t.name}</p>
              <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                with <span style={{ color: "var(--mey-text)" }}>{t.borrowed_by}</span>
                {t.due_at ? <> · due {formatDay(t.due_at)}</> : null}
              </p>
            </MeyCard>
          ))}
          {!toolsOut.length && (
            <p className="text-sm" style={{ color: "var(--mey-text-muted)" }}>Every tool is on its shelf. Borrow something before that changes.</p>
          )}
        </div>
      </section>

      {/* Next classes */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-heading text-2xl font-semibold uppercase">Next classes</h2>
          <Link href="/classes" className="font-mono text-xs font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Full schedule →
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {upcomingClasses.map((c) => (
            <MeyCard key={c.id} className="p-4">
              <p className="font-mono text-[0.65rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
                {formatWhen(c.starts_at)} · {shortBay(c.bay_id ?? "")}
              </p>
              <p className="font-heading mt-1 text-lg leading-snug font-semibold">{c.title}</p>
              <p className="mt-1 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {c.instructor} · {c.level} · {formatRand(c.price_cents)}
              </p>
            </MeyCard>
          ))}
        </div>
      </section>

      {/* Repair fund snapshot */}
      <section className="ember-blueprint border p-5" style={{ borderColor: "var(--mey-line-strong)", background: "var(--mey-surface)" }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-heading text-2xl font-semibold uppercase">The repair fund</h2>
          <Link href="/campaigns" className="font-mono text-xs font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
            Campaigns →
          </Link>
        </div>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {campaigns.map((c) => {
            const raised = raisedBy.get(c.id) ?? 0;
            const pct = Math.min(100, Math.round((raised / c.goal_cents) * 100));
            return (
              <div key={c.id}>
                <p className="font-semibold">{c.title}</p>
                <div className="mt-2 h-2.5 w-full" style={{ background: "var(--mey-surface-muted)", border: "1px solid var(--mey-line)" }} role="img" aria-label={`${pct}% funded`}>
                  <div className="h-full" style={{ width: `${pct}%`, background: "var(--mey-accent)" }} />
                </div>
                <p className="mt-2 font-mono text-xs tracking-[0.08em] uppercase" style={{ color: "var(--mey-text-muted)" }}>
                  {formatRand(raised)} of {formatRand(c.goal_cents)} · {pct}%
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
