import type { CSSProperties } from "react";
import Link from "next/link";
import { MeyButton, MeyCard, MeyEye, MeyWordmark } from "@meymatrix/ui";
import {
  ALLIANCE_EDGES,
  ALLIANCE_NODES,
  COMPONENTS,
  HERO,
  HOW_STEPS,
  MISSION,
  RANKS,
  VISION,
  type ServiceStatus,
} from "@/lib/landing";
import { SEAT_LIST } from "@/lib/site";
import type { AcademyData, AgencyData, AllianceData, CouncilData, SquadLine } from "@/lib/board-types";
import { BackButton, ReportBackButton, TransitionButton } from "./ReportActions";
import AcademyBoard from "./AcademyBoard";
import AllianceDiagram from "./AllianceDiagram";
import CallBoard from "./CallBoard";
import CouncilDemo from "./CouncilDemo";
import DirectionHeader, { ELEMENT_ACCENTS, ELEMENT_ACCENTS_INK } from "./DirectionHeader";

/** Section scope: the direction accent vars every card inside reads. */
function dirVars(element: string): CSSProperties {
  return {
    "--dir-accent": ELEMENT_ACCENTS[element] ?? "#ff0066",
    "--dir-accent-ink": ELEMENT_ACCENTS_INK[element] ?? "#c4004d",
  } as CSSProperties;
}

const muted: CSSProperties = { color: "var(--mey-text-muted)" };
const ink: CSSProperties = { color: "var(--mey-text)" };

/* ---- hero ---- */
export function HeroSection() {
  return (
    <section id="hero" className="vg-section vg-section--hero">
      <div className="w-[200px] sm:w-[330px]" aria-hidden>
        <MeyEye element="abyss" fluid crop glow="#ff0066" label="MeyVanguard abyss eye — the sword" />
      </div>
      <div style={{ fontSize: "clamp(2.75rem, 7.5vw, 5.5rem)" }}>
        <MeyWordmark element="abyss" name="Vanguard" />
      </div>
      <p className="font-mono text-[11px] uppercase tracking-[0.3em]" style={muted}>
        {HERO.eyebrow}
      </p>
      <h1 className="vg-shiny max-w-3xl text-center text-3xl font-bold sm:text-4xl md:text-5xl">
        {HERO.title}
      </h1>
      <p className="max-w-2xl text-center text-lg sm:text-xl" style={muted}>
        {HERO.subtitle}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <MeyButton href="/constitution" size="sm">
          The Constitution
        </MeyButton>
        <MeyButton href="/roadmap" variant="outline" size="sm">
          The Roadmap
        </MeyButton>
      </div>
      <nav aria-label="The seven directions" className="mt-4 flex flex-wrap justify-center gap-1.5">
        {SEAT_LIST.filter((s) => s.element !== "sun").map((s) => (
          <Link
            key={s.element}
            href={s.anchor}
            className="rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] transition hover:opacity-100"
            style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}
          >
            {s.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}

/* ---- the sword ---- */
function SectionLabel({ children }: { children: string }) {
  return (
    <p
      className="mx-auto mt-12 mb-4 max-w-4xl text-center font-mono text-[11px] uppercase tracking-[0.25em]"
      style={{ color: "var(--mey-text-muted)" }}
    >
      {children}
    </p>
  );
}

export function SwordSection() {
  return (
    <section id="sword" className="vg-section" style={dirVars("abyss")}>
      <DirectionHeader
        element="abyss"
        title="The Sword"
        accentLine="The machine that gives power back."
        intro="Not a promise — a machine. What we believe, how it runs, and the parts that make it work."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-4 sm:grid-cols-2">
        <MeyCard className="p-6 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--dir-accent)" }}>
            The Vision
          </p>
          <p className="mt-2 leading-relaxed" style={muted}>
            {VISION}
          </p>
        </MeyCard>
        <MeyCard className="p-6 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--dir-accent)" }}>
            The Mission
          </p>
          <p className="mt-2 leading-relaxed" style={muted}>
            {MISSION}
          </p>
        </MeyCard>
      </div>

      <SectionLabel>How it works</SectionLabel>
      <div className="mx-auto grid w-full max-w-4xl gap-4 sm:grid-cols-3">
        {HOW_STEPS.map((s) => (
          <MeyCard key={s.n} className="p-5 text-left">
            <div className="font-mono text-xs" style={{ color: "var(--dir-accent)" }}>
              {s.n}
            </div>
            <h3 className="mt-1 mb-2 text-xl font-semibold" style={ink}>
              {s.title}
            </h3>
            <p className="text-sm leading-relaxed" style={muted}>
              {s.body}
            </p>
          </MeyCard>
        ))}
      </div>

      <SectionLabel>The main components</SectionLabel>
      <div className="mx-auto grid w-full max-w-4xl gap-4 sm:grid-cols-3">
        {COMPONENTS.map((c) => (
          <MeyCard key={c.title} className="p-5 text-left">
            <h3 className="mb-2 font-semibold" style={ink}>
              {c.title}
            </h3>
            <p className="text-sm leading-relaxed" style={muted}>
              {c.body}
            </p>
          </MeyCard>
        ))}
      </div>
    </section>
  );
}

/* ---- the agency ---- */
const STATUS_STYLE: Record<ServiceStatus, CSSProperties> = {
  OK: { background: "rgba(34, 224, 106, 0.16)", color: "#2ee06a" },
  Degraded: { background: "rgba(255, 210, 61, 0.16)", color: "#ffd23d" },
  Down: { background: "rgba(255, 71, 87, 0.18)", color: "#ff6b7a" },
};

const REPORT_STATUS_STYLE: Record<string, CSSProperties> = {
  reported: { background: "rgba(255, 210, 61, 0.16)", color: "#ffd23d" },
  triaged: { background: "rgba(255, 138, 181, 0.16)", color: "#ff8ab5" },
  "in-progress": { background: "rgba(77, 216, 255, 0.16)", color: "#4dd8ff" },
  resolved: { background: "rgba(46, 224, 106, 0.16)", color: "#2ee06a" },
};
const REPORT_STATUS_LABEL: Record<string, string> = {
  reported: "Reported",
  triaged: "Triaged",
  "in-progress": "In progress",
  resolved: "Resolved",
};
const OUTLINE_PILL: CSSProperties = { border: "1px solid var(--mey-line-strong)", color: "var(--mey-text-muted)" };

export function AgencySection({ data }: { data: AgencyData }) {
  return (
    <section id="agency" className="vg-section" style={dirVars("earth")}>
      <DirectionHeader
        element="earth"
        title="The Agency"
        accentLine="Your Agency, on the ground."
        intro="The base unit of the movement. Any hero may found one, anywhere — no threshold, no permission from above."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-4 md:grid-cols-[5fr_6fr]">
        <MeyCard className="flex flex-col p-6 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={muted}>
            Your Agency
          </p>
          <h3 className="mt-2 text-2xl font-bold" style={ink}>
            {data.ward.name}
          </h3>
          <p className="text-xs" style={muted}>
            {data.ward.place}
          </p>
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em]" style={muted}>
                Heroes
              </p>
              <p className="vg-dir-value mt-1 text-2xl font-bold" style={{ color: "var(--dir-accent)" }}>
                {data.ward.heroes}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em]" style={muted}>
                Acts
              </p>
              <p className="mt-1 text-2xl font-bold" style={ink}>
                {data.ward.acts}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em]" style={muted}>
                Trend
              </p>
              <p className="mt-1 text-2xl font-bold" style={ink}>
                {data.ward.trend}
              </p>
            </div>
          </div>
          <Link
            href="/agency"
            className="mt-auto block rounded-full px-6 py-3 pt-3 text-center text-sm font-semibold text-white transition hover:opacity-90"
            style={{ background: "var(--dir-accent)", marginTop: "1.5rem" }}
          >
            Found your own
          </Link>
        </MeyCard>

        <MeyCard className="p-6 text-left">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={muted}>
              Rank &amp; responsibility
            </p>
            <p className="font-mono text-[11px]" style={muted}>
              no permanent leader
            </p>
          </div>
          <div className="mt-3">
            {RANKS.map((r, i) => (
              <div
                key={r.rank}
                className="flex items-center gap-4 py-3"
                style={i > 0 ? { borderTop: "1px solid var(--mey-line)" } : undefined}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-bold"
                  style={{
                    background: "color-mix(in srgb, var(--dir-accent) 16%, transparent)",
                    color: "var(--dir-accent)",
                  }}
                  aria-hidden
                >
                  {r.rank}
                </span>
                <div>
                  <p className="text-sm font-semibold" style={ink}>
                    {r.title}
                  </p>
                  <p className="text-sm" style={muted}>
                    {r.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </MeyCard>
      </div>

      <MeyCard className="mx-auto mt-4 w-full max-w-4xl p-6 text-left">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={muted}>
            Service board
          </p>
          <p className="font-mono text-[11px]" style={muted}>
            open ledger · {data.services.length + data.reports.length} lines
          </p>
        </div>
        <div className="mt-2">
          {data.services.map((row, i) => (
            <div
              key={row.id}
              className="flex items-center justify-between gap-3 py-3 text-sm"
              style={i > 0 ? { borderTop: "1px solid var(--mey-line)" } : undefined}
            >
              <span style={ink}>{row.name}</span>
              <span className="flex items-center gap-2">
                <span className="font-mono text-[11px]" style={muted}>
                  {row.whenLabel}
                </span>
                <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold" style={STATUS_STYLE[row.status as ServiceStatus]}>
                  {row.status}
                </span>
                <BackButton service={row} signedIn={data.signedIn} />
              </span>
            </div>
          ))}
          {data.reports.map((r) => (
            <div key={r.id} className="flex items-start justify-between gap-3 py-3 text-sm" style={{ borderTop: "1px solid var(--mey-line)" }}>
              <span className="min-w-0">
                <span className="font-semibold" style={{ color: "var(--dir-accent)" }}>{r.serviceName}: </span>
                <span style={muted}>{r.detail}</span>{" "}
                {r.photoUrl && (
                  <a href={r.photoUrl} target="_blank" rel="noreferrer" className="font-mono text-[10px] underline underline-offset-4" style={muted}>
                    photo
                  </a>
                )}
                {r.lastActorName && (
                  <span className="font-mono text-[10px]" style={muted}> · moved by {r.lastActorName}</span>
                )}
              </span>
              <span className="flex shrink-0 flex-wrap items-center gap-2">
                <span className="font-mono text-[11px]" style={muted}>{r.whenLabel}</span>
                <span className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold" style={REPORT_STATUS_STYLE[r.status] ?? OUTLINE_PILL}>
                  {REPORT_STATUS_LABEL[r.status] ?? r.status}
                </span>
                <ReportBackButton reportId={r.id} backs={r.backs} mine={r.myBack} signedIn={data.signedIn} />
                {data.signedIn && (r.canAdvance || r.canReopen) && (
                  <TransitionButton reportId={r.id} status={r.status} canReopen={r.canReopen} />
                )}
              </span>
            </div>
          ))}
        </div>
      </MeyCard>
      <p className="mt-4 text-center text-xs" style={muted}>
        Report a fault, back a repair, watch it close — all in the open.
      </p>
    </section>
  );
}

/* ---- the council ---- */
export function CouncilSection({ data, selectedSlug }: { data: CouncilData; selectedSlug?: string }) {
  return (
    <section id="council" className="vg-section" style={dirVars("sky")}>
      <DirectionHeader
        element="sky"
        title="The Council"
        accentLine="Votes you can take back."
        intro="Where the voting happens: vote every issue yourself, or lend your voice — to a hero you trust, or to your own AI proxy that abstains rather than guesses. Revoke it any time."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-4 sm:grid-cols-3">
        {[
          { title: "Vote yourself", body: "You decide, issue by issue — directly, with your own weight (1–100 by relevance)." },
          { title: "Follow a hero", body: "Lend your voice to someone you trust — per topic, and revoke it any time." },
          { title: "Delegate to your proxy", body: "Your rule-based AI delegate votes only from positions you recorded, explains why, and never holds office." },
        ].map((c) => (
          <MeyCard key={c.title} className="p-6 text-left">
            <h3 className="mb-2 font-semibold" style={ink}>
              {c.title}
            </h3>
            <p className="text-sm leading-relaxed" style={muted}>
              {c.body}
            </p>
          </MeyCard>
        ))}
      </div>
      <div className="mx-auto mt-4 w-full max-w-4xl">
        <CouncilDemo data={data} selectedSlug={selectedSlug} />
      </div>
      <div className="mx-auto mt-6 grid w-full max-w-4xl gap-4 text-left text-sm leading-relaxed sm:grid-cols-2" style={muted}>
        <p>
          <strong style={ink}>Weighted, not bought.</strong> Community votes carry a weight of 1–100 — set by your
          stake, competence, earned trust and age. Party votes stay equal. For issues that affect everyone, the
          weights level out.
        </p>
        <p>
          <strong style={ink}>Decided in the open.</strong> Every passed vote becomes a mandate with a named owner
          who executes it in the open — and every decision lands hash-chained in the archive, so power never
          quietly changes hands.
        </p>
      </div>
    </section>
  );
}

/* ---- the alliance ---- */
export function AllianceSection({ data }: { data?: AllianceData }) {
  const linked = data ? data.nodes.filter((n) => n.kind !== "private").length : ALLIANCE_NODES.filter((n) => n.id !== "private").length;
  const routes = data ? data.edges.length : ALLIANCE_EDGES.length;
  return (
    <section id="alliance" className="vg-section" style={dirVars("water")}>
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-10 md:flex-row-reverse md:items-center md:gap-14">
        <div className="flex w-full shrink-0 flex-col items-center gap-4 text-center md:w-[320px] md:items-start md:text-left">
          <DirectionHeader
            element="water"
            title="The Alliance"
            accentLine="A group of Agencies, one current."
            align="left"
          />
          <p className="-mt-6 text-sm leading-relaxed" style={muted}>
            One Agency alone is a puddle. An Alliance pools the acts and resources of many Agencies around a shared
            purpose — and any organisation, even another party, may join as a Private Agency, keeping its own
            identity.
          </p>
          <div className="flex gap-8">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={muted}>
                Linked
              </p>
              <p className="mt-1 font-mono text-base font-bold" style={{ color: "var(--dir-accent)" }}>
                {linked} agencies
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={muted}>
                Routes
              </p>
              <p className="mt-1 font-mono text-base font-bold" style={{ color: "var(--dir-accent)" }}>
                {routes}
              </p>
            </div>
          </div>
        </div>
        <MeyCard className="w-full flex-1 p-6">
          <AllianceDiagram data={data} />
        </MeyCard>
      </div>
      {data && (
        <div className="mx-auto mt-6 grid w-full max-w-5xl gap-4">
          <MeyCard className="p-6 text-left">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={muted}>
              Agency directory · derived counts
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {data.agencies.map((a) => (
                <li key={a.id} className="border-t pt-2 text-sm" style={{ borderColor: "var(--mey-line)" }}>
                  <span className="font-semibold" style={ink}>{a.name}</span>{" "}
                  <span className="rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase" style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text-muted)" }}>
                    {a.kind === "private" ? "Private Agency" : "Ward Agency"}{a.status === "applicant" ? " · applicant" : ""}
                  </span>
                  <span className="block text-xs" style={muted}>
                    {a.wardName ? `${a.wardName} · ` : ""}{a.members} heroes · {a.acts} verified acts
                    {a.founderName ? ` · founded by ${a.founderName}` : ""}
                    {a.alliances.length ? ` · ${a.alliances.join(", ")}` : ""}
                  </span>
                  {a.purpose && <span className="block text-xs" style={muted}>{a.purpose}</span>}
                </li>
              ))}
            </ul>
          </MeyCard>
          {data.campaigns.length > 0 && (
            <MeyCard className="p-6 text-left">
              <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={muted}>
                Shared campaigns · pooled acts
              </p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {data.campaigns.map((c) => (
                  <li key={c.id} className="border-t pt-2 text-sm" style={{ borderColor: "var(--mey-line)" }}>
                    <span className="font-semibold" style={ink}>{c.title}</span>{" "}
                    <span className="font-mono text-[11px]" style={{ color: "var(--dir-accent)" }}>{c.pooledActs} pooled acts</span>
                    <span className="block text-xs" style={muted}>{c.scope}{c.hostName ? ` · hosted by ${c.hostName}` : ""} — {c.purpose}</span>
                  </li>
                ))}
              </ul>
            </MeyCard>
          )}
        </div>
      )}
    </section>
  );
}

/* ---- the call ---- */
export function CallSection({ squads, signedIn }: { squads: SquadLine[]; signedIn: boolean; full?: boolean }) {
  return (
    <section id="call" className="vg-section" style={dirVars("air")}>
      <DirectionHeader
        element="air"
        title="The Call"
        accentLine="Squad up with other heroes."
        intro="A Squad is a team of heroes inside your Agency, formed around a campaign. Find your people here — or raise your hand and let them find you."
      />
      <div className="mx-auto w-full max-w-4xl">
        <CallBoard squads={squads} signedIn={signedIn} />
      </div>
      <div className="mt-8 text-center">
        <Link
          href="/agency"
          className="inline-block rounded-full border px-6 py-3 text-sm transition hover:opacity-80"
          style={{ borderColor: "var(--mey-line-strong)", color: "var(--mey-text)" }}
        >
          Form a Squad in your Agency
        </Link>
      </div>
    </section>
  );
}

/* ---- the academy ---- */
export function AcademySection({ data, initialModuleN }: { data: AcademyData; initialModuleN?: string }) {
  return (
    <section id="academy" className="vg-section" style={dirVars("fire")}>
      <DirectionHeader
        element="fire"
        title="The Academy"
        accentLine="Become a hero, module by module."
        intro="Short lessons that turn a recruit into an organizer. Finish one, unlock the next — this is where the forging happens."
      />
      <div className="mx-auto w-full max-w-4xl">
        <AcademyBoard data={data} initialModuleN={initialModuleN} />
      </div>
    </section>
  );
}
