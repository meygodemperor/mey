import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { MeyButton, MeyCard, MeyTable, type MeyTableColumn } from "@meymatrix/ui";
import DocumentHero from "@/components/DocumentHero";
import DirectionHeader from "@/components/DirectionHeader";
import {
  CALENDAR_TABLE,
  GATE_DEPOSIT_TABLE,
  GATE_PROVINCE_TABLE,
  GATE_REGION_TABLE,
  GATE_STATS,
  GATE_STEPS,
  NORTH_STAR,
  PARLIAMENT_NOTES,
  PARLIAMENT_TABLE,
  PLAN_PHASES,
  SLATE_TABLE,
  TARGET_TABLE,
  WATCHLIST,
  WORKSTREAMS,
} from "@/lib/roadmap-data";

export const metadata: Metadata = {
  title: "The Roadmap",
  description:
    "From founding to a decentralised democracy — seat by seat. How the ballots work, what the 15% gate costs, what 2029 must deliver, and the path from a caucus to the presidency to rewriting the rules.",
  alternates: { canonical: "/roadmap" },
};

const muted: CSSProperties = { color: "var(--mey-text-muted)" };
const ink: CSSProperties = { color: "var(--mey-text)" };
const pink: CSSProperties = { color: "var(--mey-accent2)" };

/** string[][] table → MeyTable columns/rows (numeric columns right-aligned). */
function toTable(data: string[][], numericFrom = 1) {
  const head = data[0];
  const columns: MeyTableColumn[] = head.map((label, i) => ({
    key: `c${i}`,
    label,
    align: i >= numericFrom ? ("end" as const) : undefined,
  }));
  const rows = data.slice(1).map((row) => Object.fromEntries(row.map((cell, i) => [`c${i}`, cell])));
  return { columns, rows };
}


export default function RoadmapPage() {
  const parliament = toTable(PARLIAMENT_TABLE, 99);
  const regions = toTable(GATE_REGION_TABLE);
  const provinces = toTable(GATE_PROVINCE_TABLE);
  const deposits = toTable(GATE_DEPOSIT_TABLE, 99);
  const targets = toTable(TARGET_TABLE);
  const slate = toTable(SLATE_TABLE, 99);
  const calendar = toTable(CALENDAR_TABLE, 99);

  return (
    <div className="pb-24">
      <DocumentHero
        title="The Roadmap"
        intro="From founding to a decentralised democracy — seat by seat. How the ballots work, what the 15% gate costs, what 2029 must deliver, and the path from a caucus to the presidency to rewriting the rules."
      >
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <MeyButton href="#gate" size="sm">
            The 15% gate
          </MeyButton>
          <MeyButton href="#target" variant="outline" size="sm">
            The 2029 target
          </MeyButton>
        </div>
      </DocumentHero>

      <div className="mx-auto grid w-full max-w-4xl gap-16 px-6">
        {/* North Star */}
        <section id="north-star" className="scroll-mt-40" aria-label="The North Star">
          <DirectionHeader element="abyss" title="The North Star" accentLine="Five milestones to real power." intro="What we are building toward, and the sequence that gets us there — registration, a machine, seats, a majority, and the rewrite." />
          <div className="grid gap-4">
            {NORTH_STAR.map((m) => (
              <MeyCard key={m.n} className="p-6 text-left">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={pink}>
                  {m.n} · {m.when}
                </p>
                <h3 className="mt-2 text-xl font-bold" style={ink}>
                  {m.title}
                </h3>
                <p className="mt-2 leading-relaxed" style={muted}>
                  {m.body}
                </p>
                <ul className="mt-3 grid gap-1.5">
                  {m.notes.map((n) => (
                    <li key={n} className="text-sm leading-relaxed" style={muted}>
                      <span style={pink} aria-hidden>— </span>
                      {n}
                    </li>
                  ))}
                </ul>
              </MeyCard>
            ))}
          </div>
        </section>

        {/* Parliament 101 */}
        <section id="parliament" className="scroll-mt-40" aria-label="Parliament 101">
          <DirectionHeader element="abyss" title="Parliament 101" accentLine="Where the seats actually come from." intro="Three ballots, two houses, one rule about who stands where. Get this straight and the rest of the plan follows." />
          <MeyCard className="p-6 text-left">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={pink}>
              First
            </p>
            <p className="mt-2 leading-relaxed" style={ink}>
              There is no direct presidential ballot. Voters choose parties; the National Assembly elects the
              President from among its own members, by a majority of the votes cast.
            </p>
          </MeyCard>
          <MeyCard className="mt-4 p-2 text-left sm:p-4">
            <MeyTable columns={parliament.columns} rows={parliament.rows} caption="The three ballots" />
          </MeyCard>
          <ul className="mt-5 grid gap-3">
            {PARLIAMENT_NOTES.map((n) => (
              <li key={n.slice(0, 24)} className="leading-relaxed" style={muted}>
                {n}
              </li>
            ))}
          </ul>
        </section>

        {/* The 15% gate */}
        <section id="gate" className="scroll-mt-40" aria-label="Ballot access — the 15% gate">
          <DirectionHeader element="abyss" title="Ballot access — the 15% gate" accentLine="Signatures, not speeches, get you on the ballot." intro="An unrepresented party proves its support with signatures equal to 15% of the quota for a seat. In 2024 that was tens of thousands of verified signatures — on paper." />
          <div className="grid gap-4 sm:grid-cols-2">
            <MeyCard className="p-6 text-left">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={pink}>
                Important
              </p>
              <p className="mt-2 text-sm leading-relaxed" style={muted}>
                Signatures were physical (wet ink) in 2024 — scanned and uploaded, not digital. An ID number is not
                a signature: the ID is verified against the voters&apos; roll, but the signature itself had to be
                written.
              </p>
            </MeyCard>
            <MeyCard className="p-6 text-left">
              <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={pink}>
                Watch
              </p>
              <p className="mt-2 text-sm leading-relaxed" style={muted}>
                This is live, litigated ground. The parity challenge and the push for online signatures could change
                the rule before 2029 — so plan for ink, and watch the reforms.
              </p>
            </MeyCard>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {GATE_STATS.map((s) => (
              <MeyCard key={s.label} className="p-6 text-center">
                <p className="font-mono text-3xl font-bold" style={pink}>
                  {s.value}
                </p>
                <p className="mt-2 font-mono text-[10px] uppercase leading-relaxed tracking-[0.18em]" style={muted}>
                  {s.label}
                </p>
              </MeyCard>
            ))}
          </div>

          <MeyCard className="mt-4 p-2 text-left sm:p-4">
            <MeyTable columns={regions.columns} rows={regions.rows} caption="Regions — National Assembly (15% of quota, 2024)" />
          </MeyCard>
          <MeyCard className="mt-4 p-2 text-left sm:p-4">
            <MeyTable columns={provinces.columns} rows={provinces.rows} caption="Provinces — Provincial Legislatures (15% of quota, 2024)" />
          </MeyCard>
          <MeyCard className="mt-4 p-2 text-left sm:p-4">
            <MeyTable columns={deposits.columns} rows={deposits.rows} caption="Deposits (2024)" />
          </MeyCard>
          <p className="mt-3 text-sm" style={muted}>
            A seat won in the relevant election refunds the deposit.
          </p>

          <h3 className="mt-8 text-xl font-bold" style={ink}>
            How the gate is cleared
          </h3>
          <ol className="mt-3 grid gap-3">
            {GATE_STEPS.map((step, i) => (
              <li key={i} className="flex gap-3 leading-relaxed" style={muted}>
                <span className="font-mono font-bold" style={pink} aria-hidden>
                  {i + 1}.
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm leading-relaxed" style={muted}>
            Figures are the Electoral Commission&apos;s published 2024 numbers, the best available baseline. Every
            election recalculates the quotas. Registration is separate and cheaper: 1 000 signatures and a fee.
          </p>
        </section>

        {/* The 2029 target */}
        <section id="target" className="scroll-mt-40" aria-label="The 2029 target">
          <DirectionHeader element="abyss" title="The 2029 target" accentLine="Aim for a caucus, not a miracle." intro="Ten to fifteen seats is ambitious for a first outing and still enough to change everything that follows — a platform now, a majority later." />
          <p className="max-w-3xl leading-relaxed" style={muted}>
            Ten to fifteen seats is ambitious for a first outing and still enough to change everything that follows
            — a platform now, a majority later.
          </p>
          <ul className="mt-4 grid gap-3">
            {[
              "Seats are proportional to the vote. On 2024 turnout (about 16.08m valid national votes) a seat cost roughly 40 000 votes — so 10–15 seats means about 400 000–600 000 votes (2.5–3.75%).",
              "One seat is the switch that matters: it makes the Party a represented party — public funding through the PRF, parliamentary allowances, a national platform, and exemption from the 15% gate in 2034.",
              "10–15 seats is aspirational but proven: ActionSA and the PA landed 6 and 9 in their first real outings. It gives a real caucus now, and a growth curve into a 2034 majority.",
            ].map((n) => (
              <li key={n.slice(0, 24)} className="leading-relaxed" style={muted}>
                <span style={pink} aria-hidden>— </span>
                {n}
              </li>
            ))}
          </ul>
          <MeyCard className="mt-5 p-2 text-left sm:p-4">
            <MeyTable columns={targets.columns} rows={targets.rows} caption="What each threshold buys" />
          </MeyCard>
          <p className="mt-3 text-sm leading-relaxed" style={muted}>
            On 2024 turnout, a seat cost roughly 40 000 votes. The 2029 aim is 10–15 seats (2.5–3.75%); the twin
            thresholds for later are 201 to govern and 267–300 to rewrite.
          </p>
        </section>

        {/* The slate */}
        <section id="slate" className="scroll-mt-40" aria-label="The slate">
          <DirectionHeader element="abyss" title="The slate" accentLine="Fill the ballot — cover every outcome." intro="Voters pick the party, so a deeper slate never loses. It covers withdrawals, feeds the broadcast formula, and costs nothing extra in deposits." />
          <MeyCard className="p-2 text-left sm:p-4">
            <MeyTable columns={slate.columns} rows={slate.rows} caption="About 200 heroes across every list" />
          </MeyCard>
          <ul className="mt-4 grid gap-3">
            {[
              "Voters pick the party, not the person — so extra names never lose. Fielding deeper covers disqualifications or withdrawals, and orders the seat hand-off down the list.",
              "Party Election Broadcasts are allocated 60% by the number of candidates fielded, 25% by seats held, 15% basic — so a fuller slate means more free airtime.",
              "Deposits are paid per list, not per candidate — so additional names on a list cost nothing at the Electoral Commission.",
            ].map((n) => (
              <li key={n.slice(0, 24)} className="leading-relaxed" style={muted}>
                <span style={pink} aria-hidden>— </span>
                {n}
              </li>
            ))}
          </ul>
        </section>

        {/* The plan */}
        <section id="plan" className="scroll-mt-40" aria-label="The plan">
          <DirectionHeader element="abyss" title="The plan" accentLine="Six phases, one direction." intro="From a legal person to a majority to a rewrite — each phase hands the next one its foundation." />
          <div className="grid gap-4 sm:grid-cols-2">
            {PLAN_PHASES.map((p) => (
              <MeyCard key={p.phase} className="p-6 text-left">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={pink}>
                  {p.phase} · {p.when}
                </p>
                <h3 className="mt-2 text-lg font-bold" style={ink}>
                  {p.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed" style={muted}>
                  {p.lead}
                </p>
                <ul className="mt-3 grid gap-1.5">
                  {p.steps.map((s) => (
                    <li key={s} className="text-sm leading-relaxed" style={muted}>
                      <span style={pink} aria-hidden>— </span>
                      {s}
                    </li>
                  ))}
                </ul>
              </MeyCard>
            ))}
          </div>
        </section>

        {/* Workstreams */}
        <section id="workstreams" className="scroll-mt-40" aria-label="Workstreams">
          <DirectionHeader element="abyss" title="Workstreams" accentLine="Seven engines running at once." intro="The standing work that turns the plan from a document into a machine." />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WORKSTREAMS.map((w) => (
              <MeyCard key={w.title} className="p-5 text-left">
                <h3 className="font-semibold" style={ink}>
                  {w.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={muted}>
                  {w.body}
                </p>
              </MeyCard>
            ))}
          </div>
        </section>

        {/* Watch-list & calendar */}
        <section id="watchlist" className="scroll-mt-40" aria-label="Watch-list & calendar">
          <DirectionHeader element="abyss" title="Watch-list & calendar" accentLine="The risks, and the dates that don't move." intro="What could change under us, and the compliance steps that decide whether we make the ballot at all." />
          <div className="grid gap-4 sm:grid-cols-2">
            {WATCHLIST.map((w) => (
              <MeyCard key={w.title} className="p-5 text-left">
                <h3 className="font-semibold" style={ink}>
                  {w.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={muted}>
                  {w.body}
                </p>
              </MeyCard>
            ))}
          </div>
          <MeyCard className="mt-4 p-2 text-left sm:p-4">
            <MeyTable columns={calendar.columns} rows={calendar.rows} caption="Compliance calendar" />
          </MeyCard>
          <p className="mt-3 text-sm leading-relaxed" style={muted}>
            Dates are modelled on the 2024 election cycle. The 2029 timetable will be set when the election is
            proclaimed.
          </p>
        </section>
      </div>
    </div>
  );
}
