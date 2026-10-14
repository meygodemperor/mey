"use client";

import {
  MeyButton,
  MeyCard,
  MeyLedger,
  MeyManifestSpellCard,
  MeyMasterTitle,
  MeyTagBox,
} from "@meygod/core";
import SectionHead, { accent } from "@/components/SectionHead";
import {
  BALLOTS,
  CALENDAR,
  DEPOSITS,
  DEPOSIT_REFUND,
  GATE_CALLS,
  GATE_STEPS,
  GATE_TOTALS,
  MILESTONES,
  PARLIAMENT_NOTES,
  PHASES,
  PROVINCE_SIGNATURES,
  REGION_SIGNATURES,
  RISKS,
  SLATE,
  SLATE_NOTES,
  TARGET_NOTES,
  THRESHOLDS,
  WORKSTREAMS,
} from "@/lib/roadmap";

/** The page accent — one current across the roadmap. */
const ACCENT = "#ff0066";

/** Group digits with spaces (no locale dependency, hydration-safe). */
const sp = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Small dot used for list bullets across the page. */
const Dot = () => (
  <span
    className="mt-2 block h-1.5 w-1.5 shrink-0 rounded-full"
    style={{ background: "var(--dir-accent)" }}
  />
);

/* ------------------------------------------------------------------ */
/* HERO                                                                */
/* ------------------------------------------------------------------ */
export function RoadmapHero() {
  return (
    <section id="roadmap" className="section section--hero" style={accent(ACCENT)}>
      <MeyMasterTitle brand="vanguard" qr={false} />
      <h1 className="shiny-text max-w-3xl text-center text-3xl font-bold leading-[1.15] sm:text-4xl md:text-5xl">
        The Roadmap
      </h1>
      <p className="max-w-2xl text-center text-lg leading-relaxed text-[var(--color-text-muted)] sm:text-xl">
        From founding to a decentralised democracy — seat by seat. How the ballots work, what the
        15% gate costs, what 2029 must deliver, and the path from a Coalition to the presidency to
        rewriting the rules.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <MeyButton brand="vanguard" tone="primary" href="#gate">
          The 15% gate
        </MeyButton>
        <MeyButton brand="vanguard" tone="secondary" href="#target">
          The 2029 target
        </MeyButton>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* THE NORTH STAR                                                      */
/* ------------------------------------------------------------------ */
export function NorthStar() {
  return (
    <section id="north-star" className="section" style={accent(ACCENT)}>
      <SectionHead
        brand="vanguard"
        label="Abyss sigil"
        name="The North Star"
        tagline="Five milestones to real power."
        blurb="What we are building toward, and the sequence that gets us there — registration, a machine, seats, a majority, and the rewrite."
      />
      <div className="mx-auto grid w-full max-w-5xl gap-4 md:grid-cols-2">
        {MILESTONES.map((m) => (
          <MeyCard key={m.id} brand="vanguard" className="p-6 text-left">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
                {m.label}
              </span>
              <MeyTagBox brand="vanguard" color={m.state === "now" ? "red" : "ink"} size="sm">
                {m.window}
              </MeyTagBox>
            </div>
            <h3 className="mt-2 font-heading text-xl font-bold text-text">{m.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">{m.body}</p>
            <ul className="mt-3 space-y-1.5">
              {m.points.map((p, i) => (
                <li key={i} className="flex gap-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
                  <Dot />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </MeyCard>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* PARLIAMENT 101                                                      */
/* ------------------------------------------------------------------ */
export function Parliament() {
  return (
    <section id="parliament" className="section" style={accent(ACCENT)}>
      <SectionHead
        brand="empire"
        label="Sky sigil"
        name="Parliament 101"
        tagline="Where the seats actually come from."
        blurb="Three ballots, two houses, one rule about who stands where. Get this straight and the rest of the plan follows."
      />

      <div className="mx-auto w-full max-w-4xl space-y-4">
        <MeyCard brand="vanguard" className="p-5 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--dir-accent)" }}>
            First
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
            There is no direct presidential ballot. Voters choose parties; the National Assembly
            elects the President from among its own members, by a majority of the votes cast.
          </p>
        </MeyCard>

        <MeyLedger
          brand="vanguard"
          rowHeight="3.4rem"
          columns={[{ label: "Ballot" }, { label: "Fills" }, { label: "Seats" }, { label: "Who stands" }]}
          rowCount={BALLOTS.length}
          renderCell={(n, i) => {
            const b = BALLOTS[n - 1];
            if (i === 0) {
              return (
                <span>
                  {b.name}
                  {b.parliament && (
                    <span
                      className="ml-2 rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider"
                      style={{
                        borderColor: "color-mix(in srgb, var(--dir-accent) 45%, transparent)",
                        color: "var(--color-blush)",
                      }}
                    >
                      Parliament
                    </span>
                  )}
                </span>
              );
            }
            return [b.fills, b.seats, b.who][i - 1];
          }}
        />

        <ul className="space-y-2.5">
          {PARLIAMENT_NOTES.map((n, i) => (
            <li key={i} className="flex gap-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
              <Dot />
              <span>{n}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* THE 15% GATE                                                        */
/* ------------------------------------------------------------------ */
export function Gate() {
  const totals = [
    { num: GATE_TOTALS.nationalRegional, cap: "National + regional (highest region)" },
    { num: GATE_TOTALS.allProvinces, cap: "All nine provincial 15%s, combined" },
    { num: GATE_TOTALS.fullContest, cap: "Full national + provincial contest" },
  ];
  return (
    <section id="gate" className="section" style={accent(ACCENT)}>
      <SectionHead
        brand="vanguard"
        label="Abyss sigil"
        name="Ballot access — the 15% gate"
        tagline="Signatures, not speeches, get you on the ballot."
        blurb="An unrepresented party proves its support with signatures equal to 15% of the quota for a seat. In 2024 that was tens of thousands of verified signatures — on paper."
      />

      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div className="space-y-3">
          {GATE_CALLS.map((c, i) => (
            <MeyCard key={i} brand="vanguard" className="p-5 text-left">
              <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--dir-accent)" }}>
                {i === 0 ? "Important" : "Watch"}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">{c}</p>
            </MeyCard>
          ))}
        </div>

        <dl className="grid gap-4 sm:grid-cols-3">
          {totals.map((t) => (
            <div key={t.cap} className="landing-card p-5 text-left">
              <dd className="font-heading text-3xl font-bold" style={{ color: "var(--dir-accent)" }}>
                {sp(t.num)}
              </dd>
              <dt className="mt-1 font-mono text-[10px] uppercase tracking-[0.15em] leading-relaxed text-[var(--color-caption)]">
                {t.cap}
              </dt>
            </div>
          ))}
        </dl>

        <div>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
            Regions — National Assembly (15% of quota, 2024)
          </p>
          <MeyLedger
            brand="vanguard"
            rowHeight="3.4rem"
            columns={[{ label: "Region" }, { label: "Seats" }, { label: "Quota" }, { label: "15%" }]}
            rowCount={REGION_SIGNATURES.length}
            renderCell={(n, i) => {
              const r = REGION_SIGNATURES[n - 1];
              return [r.region, r.seats, sp(r.quota), sp(r.fifteen)][i];
            }}
          />
        </div>

        <div>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
            Provinces — Provincial Legislatures (15% of quota, 2024)
          </p>
          <MeyLedger
            brand="vanguard"
            rowHeight="3.4rem"
            columns={[{ label: "Province" }, { label: "Seats" }, { label: "15%" }]}
            rowCount={PROVINCE_SIGNATURES.length}
            renderCell={(n, i) => {
              const p = PROVINCE_SIGNATURES[n - 1];
              return [p.province, p.seats, sp(p.fifteen)][i];
            }}
          />
        </div>

        <div>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
            Deposits (2024)
          </p>
          <MeyLedger
            brand="vanguard"
            rowHeight="3.4rem"
            columns={[{ label: "Contest" }, { label: "Amount" }]}
            rowCount={DEPOSITS.length}
            renderCell={(n, i) => {
              const d = DEPOSITS[n - 1];
              return [d.what, d.amount][i];
            }}
          />
          <p className="mt-3 text-xs text-[var(--color-text-muted)]">{DEPOSIT_REFUND}</p>
        </div>

        <div>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
            How the gate is cleared
          </p>
          <ol className="space-y-2.5">
            {GATE_STEPS.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-[var(--color-text-muted)]">
                <span className="font-mono text-xs" style={{ color: "var(--color-blush)" }}>
                  {i + 1}.
                </span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs leading-relaxed text-[var(--color-caption)]">
            Figures are the Electoral Commission's published 2024 numbers, the best available
            baseline. Every election recalculates the quotas. Registration is separate and
            cheaper: 1 000 signatures and a fee.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* THE 2029 TARGET                                                     */
/* ------------------------------------------------------------------ */
export function Target() {
  return (
    <section id="target" className="section" style={accent(ACCENT)}>
      <SectionHead
        brand="foundry"
        label="Earth sigil"
        name="The 2029 target"
        tagline="Aim for a Coalition, not a miracle."
        blurb="Ten to fifteen seats is ambitious for a first outing and still enough to change everything that follows — a platform now, a majority later."
      />
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <ul className="space-y-2.5">
          {TARGET_NOTES.map((n, i) => (
            <li key={i} className="flex gap-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
              <Dot />
              <span>{n}</span>
            </li>
          ))}
        </ul>
        <MeyLedger
          brand="vanguard"
          rowHeight="3.4rem"
          columns={[
            { label: "Goal" },
            { label: "Seats" },
            { label: "% of vote" },
            { label: "Votes (2024 scale)" },
          ]}
          rowCount={THRESHOLDS.length}
          renderCell={(n, i) => {
            const t = THRESHOLDS[n - 1];
            return [t.goal, t.seats, t.pct, t.votes][i];
          }}
        />
        <p className="text-xs leading-relaxed text-[var(--color-caption)]">
          On 2024 turnout, a seat cost roughly 40 000 votes. The 2029 aim is 10–15 seats
          (2.5–3.75%); the twin thresholds for later are 201 to govern and 267–300 to rewrite.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* THE SLATE                                                           */
/* ------------------------------------------------------------------ */
export function Slate() {
  return (
    <section id="slate" className="section" style={accent(ACCENT)}>
      <SectionHead
        brand="buddy"
        label="Air sigil"
        name="The slate"
        tagline="Fill the ballot — cover every outcome."
        blurb="Voters pick the party, so a deeper slate never loses. It covers withdrawals, feeds the broadcast formula, and costs nothing extra in deposits."
      />
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <MeyLedger
          brand="vanguard"
          rowHeight="3.6rem"
          columns={[{ label: "List" }, { label: "Heroes" }, { label: "Priority" }, { label: "Notes" }]}
          rowCount={SLATE.length}
          renderCell={(n, i) => {
            const s = SLATE[n - 1];
            return [s.list, s.names, s.priority, s.notes][i];
          }}
        />
        <ul className="space-y-2.5">
          {SLATE_NOTES.map((n, i) => (
            <li key={i} className="flex gap-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
              <Dot />
              <span>{n}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* THE PLAN                                                            */
/* ------------------------------------------------------------------ */
export function Plan() {
  return (
    <section id="plan" className="section" style={accent(ACCENT)}>
      <SectionHead
        brand="cult"
        label="Fire sigil"
        name="The plan"
        tagline="Six phases, one direction."
        blurb="From a legal person to a majority to a rewrite — each phase hands the next one its foundation."
      />
      <div className="mx-auto grid w-full max-w-5xl gap-4 md:grid-cols-2">
        {PHASES.map((p) => (
          <MeyManifestSpellCard
            key={p.id}
            brand="vanguard"
            eyebrow={p.label}
            title={p.title}
            subtitle={p.window}
            className="text-left"
          >
            <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">{p.body}</p>
            <ul className="mt-3 space-y-1.5">
              {p.items.map((it, i) => (
                <li key={i} className="flex gap-2 text-xs leading-relaxed text-[var(--color-text-muted)]">
                  <Dot />
                  <span>{it}</span>
                </li>
              ))}
            </ul>
          </MeyManifestSpellCard>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* WORKSTREAMS                                                         */
/* ------------------------------------------------------------------ */
export function Workstreams() {
  return (
    <section id="workstreams" className="section" style={accent(ACCENT)}>
      <SectionHead
        brand="hero"
        label="Water sigil"
        name="Workstreams"
        tagline="Seven engines running at once."
        blurb="The standing work that turns the plan from a document into a machine."
      />
      <div className="mx-auto grid w-full max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {WORKSTREAMS.map((w) => (
          <MeyCard key={w.id} brand="vanguard" className="p-5 text-left">
            <h3 className="font-heading text-lg font-semibold text-text">{w.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">{w.body}</p>
          </MeyCard>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* WATCH-LIST & CALENDAR                                               */
/* ------------------------------------------------------------------ */
export function Watch() {
  return (
    <section id="watch" className="section" style={accent(ACCENT)}>
      <SectionHead
        brand="vanguard"
        label="Abyss sigil"
        name="Watch-list & calendar"
        tagline="The risks, and the dates that don't move."
        blurb="What could change under us, and the compliance steps that decide whether we make the ballot at all."
      />
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {RISKS.map((r) => (
            <MeyCard key={r.id} brand="vanguard" className="p-5 text-left">
              <h3 className="font-heading text-lg font-semibold text-text">{r.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">{r.body}</p>
            </MeyCard>
          ))}
        </div>

        <div>
          <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
            Compliance calendar
          </p>
          <MeyLedger
            brand="vanguard"
            rowHeight="3.6rem"
            columns={[{ label: "When" }, { label: "Step" }, { label: "What happens" }]}
            rowCount={CALENDAR.length}
            renderCell={(n, i) => {
              const c = CALENDAR[n - 1];
              return [c.when, c.title, c.body][i];
            }}
          />
          <p className="mt-3 text-xs leading-relaxed text-[var(--color-caption)]">
            Dates are modelled on the 2024 election cycle. The 2029 timetable will be set when the
            election is proclaimed.
          </p>
        </div>
      </div>
    </section>
  );
}
