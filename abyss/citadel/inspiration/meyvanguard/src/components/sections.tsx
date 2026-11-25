"use client";

import { useState } from "react";
import { MeyButton, MeyEye } from "@meygod/core";
import { MeyVanguardEye, MeyWordmark } from "@meyvanguard/core";
import SectionHead, { accent } from "@/components/SectionHead";
import {
  components,
  howItWorks,
  memberById,
  ranks,
  teamUps,
  voteWays,
} from "@/lib/mock";

/* ------------------------------------------------------------------ */
/* HERO — who we are                                                   */
/* ------------------------------------------------------------------ */
export function Hero() {
  return (
    <section id="hero" className="section section--hero">
      <div className="mb-0 w-[220px] sm:w-[440px]">
        <MeyVanguardEye fluid glow />
      </div>
      <MeyWordmark className="text-5xl font-bold leading-[1.1] sm:text-7xl md:text-8xl" />
      <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--color-text-muted)]">
        Bellville · Cape Town · 4 November 2026
      </p>
      <h1 className="shiny-text max-w-3xl text-center text-3xl font-bold leading-[1.15] sm:text-4xl md:text-5xl">
        Awaken. Overcome. Transcend.
      </h1>
      <p className="font-heading text-lg text-[var(--color-text-muted)] sm:text-xl">
        Power to the People, by its Heroes
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <MeyButton brand="vanguard" tone="primary" href="/constitution">
          The Constitution
        </MeyButton>
        <MeyButton brand="vanguard" tone="secondary" href="/roadmap">
          The Roadmap
        </MeyButton>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em]">
        {["Sword", "Agency", "Council", "Alliance", "Call", "Academy"].map((t) => (
          <span key={t} className="glass rounded-full px-3 py-1 text-[var(--color-blush)]">
            {t}
          </span>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* SWORD — vision, mission, how it works, main components              */
/* ------------------------------------------------------------------ */
export function Sword() {
  return (
    <section id="sword" className="section" style={accent("#ff0066")}>
      <SectionHead
        brand="vanguard"
        label="Abyss sigil"
        name="The Sword"
        tagline="The machine that gives power back."
        blurb="Not a promise — a machine. What we believe, how it runs, and the parts that make it work."
      />

      <div className="mx-auto grid w-full max-w-4xl gap-4 md:grid-cols-2">
        <article className="landing-card p-6 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--dir-accent)" }}>
            The Vision
          </p>
          <p className="mt-2 leading-relaxed text-[var(--color-text-muted)]">
            Complete decentralized authority by the people — every authority affecting a
            community brought back under the power of that community, from the ward up.
          </p>
        </article>
        <article className="landing-card p-6 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: "var(--dir-accent)" }}>
            The Mission
          </p>
          <p className="mt-2 leading-relaxed text-[var(--color-text-muted)]">
            Build the machine that makes itself unnecessary — take real authority, record every
            bit of it in the open, and hand the power to the people who live with the consequences.
          </p>
        </article>
      </div>

      <p className="mx-auto mt-12 mb-4 max-w-4xl text-center font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
        How it works
      </p>
      <div className="mx-auto grid w-full max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {howItWorks.map((s) => (
          <article key={s.n} className="landing-card p-5 text-left">
            <span className="font-mono text-xs" style={{ color: "var(--dir-accent)" }}>
              {s.n}
            </span>
            <h3 className="mt-1 font-semibold text-text">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
              {s.body}
            </p>
          </article>
        ))}
      </div>

      <p className="mx-auto mt-12 mb-4 max-w-4xl text-center font-mono text-[11px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
        The main components
      </p>
      <div className="mx-auto grid w-full max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {components.map((c) => (
          <article key={c.name} className="landing-card p-5 text-left">
            <h3 className="font-semibold text-text">{c.name}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">{c.blurb}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* AGENCY — the base unit                                              */
/* ------------------------------------------------------------------ */
export function Agency() {
  const services = [
    { name: "Water", status: "OK", note: "2h ago" },
    { name: "Electricity", status: "Degraded", note: "1d ago" },
    { name: "Roads", status: "Down", note: "3d ago" },
    { name: "Street lighting", status: "Degraded", note: "1d ago" },
    { name: "Waste collection", status: "OK", note: "5h ago" },
    { name: "Safety & patrols", status: "OK", note: "30m ago" },
  ];
  const statusColor: Record<string, string> = {
    OK: "#22c55e",
    Degraded: "#f59e0b",
    Down: "#ef4444",
  };
  return (
    <section id="agency" className="section" style={accent("#cc00ff")}>
      <SectionHead
        brand="foundry"
        label="Earth sigil"
        name="The Agency"
        tagline="Your Agency, on the ground."
        blurb="The base unit of the movement. Any hero may found one, anywhere — no threshold, no permission from above."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-4 md:grid-cols-[1fr_1.15fr]">
        <div className="landing-card flex flex-col p-6 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
            Your Agency
          </p>
          <h3 className="mt-1 text-3xl font-bold text-text">Bellville</h3>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            Ward · Cape Town Metro
          </p>
          <dl className="mt-6 grid grid-cols-3 gap-3 font-mono text-[10px]">
            <div>
              <dt className="text-[var(--color-caption)]">HEROES</dt>
              <dd className="mt-1 text-2xl font-bold" style={{ color: "var(--dir-accent)" }}>
                412
              </dd>
            </div>
            <div>
              <dt className="text-[var(--color-caption)]">ACTS</dt>
              <dd className="mt-1 text-2xl font-bold text-text">84</dd>
            </div>
            <div>
              <dt className="text-[var(--color-caption)]">TREND</dt>
              <dd className="mt-1 text-2xl font-bold text-text">+18%</dd>
            </div>
          </dl>
          <button
            className="mt-auto w-full rounded-full px-5 py-2.5 text-sm font-semibold text-white"
            style={{ background: "var(--dir-accent)" }}
          >
            Found your own
          </button>
        </div>
        <div className="landing-card p-6 text-left">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
              Rank & responsibility
            </p>
            <p className="font-mono text-[10px] text-[var(--color-caption)]">no permanent leader</p>
          </div>
          <ul className="mt-3 divide-y divide-[var(--color-line)]">
            {ranks.map((r) => (
              <li key={r.rank} className="flex items-center gap-3 py-2.5">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold"
                  style={{ color: "var(--dir-accent)", background: "color-mix(in srgb, var(--dir-accent) 16%, transparent)" }}
                >
                  {r.rank}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-text">{r.title}</span>
                  <span className="block text-xs text-[var(--color-text-muted)]">{r.blurb}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="landing-card mx-auto mt-4 w-full max-w-4xl p-6 text-left">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
            Service board
          </p>
          <p className="font-mono text-[10px] text-[var(--color-caption)]">open ledger · 6 lines</p>
        </div>
        <ul className="mt-3 divide-y divide-[var(--color-line)]">
          {services.map((s) => (
            <li key={s.name} className="flex items-center justify-between py-2.5">
              <span className="text-sm text-text">{s.name}</span>
              <span className="flex items-center gap-2">
                <span className="font-mono text-[10px] text-[var(--color-caption)]">{s.note}</span>
                <span
                  className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold"
                  style={{
                    color: statusColor[s.status],
                    background: `color-mix(in srgb, ${statusColor[s.status]} 18%, transparent)`,
                  }}
                >
                  {s.status}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-[var(--color-text-muted)]">
          Report a fault, back a repair, watch it close — all in the open.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* COUNCIL — liquid democracy                                          */
/* ------------------------------------------------------------------ */
export function Council() {
  const [voice, setVoice] = useState<string>("self");
  const voiceText: Record<string, string> = {
    self: "You vote every issue yourself. Your voice moves for no one but you.",
    person: "Your voice stands with a hero you trust. One tap recalls it — no five-year wait.",
    ai: "An AI votes as you would. Inspect every call, override it, recall it any time.",
    hold: "Your voice is undelegated. Nothing moves in your name until you mark it.",
  };
  const options = [
    { key: "self", label: "Vote myself" },
    { key: "person", label: "Follow a hero" },
    { key: "ai", label: "Delegate to an AI" },
    { key: "hold", label: "Hold my own vote" },
  ];
  return (
    <section id="council" className="section" style={accent("#44ffff")}>
      <SectionHead
        brand="empire"
        label="Sky sigil"
        name="The Council"
        tagline="Votes you can take back."
        blurb="Liquid democracy: vote every issue yourself, or lend your voice — to a hero you trust, or an AI that votes like you. Revoke it any time."
      />

      <div className="mx-auto grid w-full max-w-4xl gap-4 md:grid-cols-3">
        {voteWays.map((w) => (
          <article key={w.key} className="landing-card p-5 text-left">
            <h3 className="font-semibold text-text">{w.label}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">{w.blurb}</p>
          </article>
        ))}
      </div>

      <div className="landing-card mx-auto mt-4 w-full max-w-4xl p-5 text-left">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-caption)]">
          Your voice, your recall (demo)
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {options.map((o) => (
            <button
              key={o.key}
              onClick={() => setVoice(o.key)}
              className={`rounded-full border px-4 py-1.5 text-xs transition-colors ${voice === o.key ? "border-transparent bg-white text-black" : "border-[var(--color-line-soft)] text-text"}`}
            >
              {o.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-[var(--color-text-muted)]">{voiceText[voice]}</p>
      </div>

      <div className="mx-auto mt-6 grid w-full max-w-4xl gap-4 sm:grid-cols-2">
        <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
          <span className="font-semibold text-text">Weighted, not bought.</span> Community votes
          carry a weight of 1–100 — set by your stake, competence, earned trust and age. Party
          votes stay equal. For issues that affect everyone, the weights level out.
        </p>
        <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
          <span className="font-semibold text-text">Guarded, not owned.</span> A reasoned veto
          protects the founding values — nothing else. Every decision lands in the open ledger,
          so power never quietly changes hands.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* ALLIANCE — the network of Agencies                                  */
/* ------------------------------------------------------------------ */
export function Alliance() {
  const marks = [
    { id: "bellville", x: 50, y: 12, label: "Bellville" },
    { id: "kraaifontein", x: 15, y: 32, label: "Kraaifontein" },
    { id: "stellenbosch", x: 84, y: 30, label: "Stellenbosch" },
    { id: "brackenfell", x: 28, y: 54, label: "Brackenfell" },
    { id: "durbanville", x: 70, y: 54, label: "Durbanville" },
    { id: "observatory", x: 18, y: 76, label: "Observatory" },
    { id: "newlands", x: 58, y: 82, label: "Newlands" },
    { id: "private", x: 88, y: 72, label: "Private Agency" },
  ];
  const edges: [string, string][] = [
    ["bellville", "kraaifontein"], ["bellville", "stellenbosch"], ["bellville", "brackenfell"],
    ["bellville", "durbanville"], ["kraaifontein", "brackenfell"], ["brackenfell", "observatory"],
    ["observatory", "newlands"], ["newlands", "durbanville"], ["durbanville", "private"],
    ["newlands", "private"],
  ];
  const byId = (id: string) => marks.find((n) => n.id === id)!;
  return (
    <section id="alliance" className="section" style={accent("#0066ff")}>
      <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-10 md:flex-row-reverse md:items-center md:gap-14">
        <div className="flex w-full shrink-0 flex-col items-center gap-4 text-center md:w-[320px] md:items-start md:text-left">
          <div className="w-[110px]">
            <MeyEye brand="hero" fluid label="Water sigil" />
          </div>
          <h2 className="whitespace-nowrap text-4xl font-bold sm:text-5xl">The Alliance</h2>
          <p className="font-heading text-lg" style={{ color: "var(--dir-accent)" }}>
            A group of Agencies, one current.
          </p>
          <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
            One Agency alone is a puddle. An Alliance pools the acts and resources of many
            Agencies around a shared purpose — and any organisation, even another party, may
            join as a Private Agency, keeping its own identity.
          </p>
          <dl className="mt-2 flex gap-6 font-mono text-xs">
            <div>
              <dt className="text-[var(--color-caption)]">LINKED</dt>
              <dd className="text-lg font-bold" style={{ color: "var(--dir-accent)" }}>7 agencies</dd>
            </div>
            <div>
              <dt className="text-[var(--color-caption)]">ROUTES</dt>
              <dd className="text-lg font-bold" style={{ color: "var(--dir-accent)" }}>{edges.length}</dd>
            </div>
          </dl>
        </div>
        <div className="landing-card relative mx-auto aspect-square w-full max-w-[420px] p-4 md:flex-1">
          <svg viewBox="0 0 100 100" className="h-full w-full">
            {edges.map(([a, b]) => {
              const na = byId(a);
              const nb = byId(b);
              return (
                <line
                  key={`${a}-${b}`}
                  x1={na.x}
                  y1={na.y}
                  x2={nb.x}
                  y2={nb.y}
                  stroke="var(--dir-accent)"
                  strokeWidth="0.5"
                  strokeOpacity="0.5"
                  strokeDasharray="2 2"
                />
              );
            })}
            {marks.map((n) => (
              <g key={n.id}>
                <circle cx={n.x} cy={n.y} r="2.6" fill="var(--dir-accent)" />
                <circle cx={n.x} cy={n.y} r="4.6" fill="none" stroke="var(--dir-accent)" strokeWidth="0.4" strokeOpacity="0.5" />
                <text
                  x={n.x}
                  y={n.y - 6}
                  textAnchor="middle"
                  className="font-mono"
                  style={{ fontSize: "3px", fill: "var(--color-text-muted)" }}
                >
                  {n.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* CALL — squad up with other heroes                                   */
/* ------------------------------------------------------------------ */
export function Call() {
  const [squaded, setSquaded] = useState<string[]>([]);
  return (
    <section id="call" className="section" style={accent("#22e06a")}>
      <SectionHead
        brand="buddy"
        label="Air sigil"
        name="The Call"
        tagline="Squad up with other heroes."
        blurb="A Squad is a team of heroes inside your Agency, formed around a campaign. Find your people here — or raise your hand and let them find you."
      />
      <div className="mx-auto grid w-full max-w-4xl gap-3 sm:grid-cols-2">
        {teamUps.map((t) => {
          const h = memberById(t.memberId);
          const joined = squaded.includes(t.id);
          return (
            <article key={t.id} className="landing-card flex gap-4 p-4 text-left">
              <div
                className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl"
                style={{ border: "1px solid var(--dir-accent)", background: "rgba(34,224,106,0.08)" }}
              >
                <span className="text-xl font-bold leading-none" style={{ color: "var(--dir-accent)" }}>
                  {h.rank}
                </span>
                <span className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--color-caption)]">
                  rank
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white">{h.name}</span>
                  <span className="font-mono text-[10px] text-[var(--color-caption)]">
                    {h.handle} · {h.agency}
                  </span>
                </div>
                <p className="mt-1 text-sm text-text">{t.brings}</p>
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">Looking for: {t.looking}</p>
                <button
                  onClick={() => setSquaded((s) => (joined ? s.filter((x) => x !== t.id) : [...s, t.id]))}
                  className={`mt-3 rounded-full px-4 py-1.5 text-xs font-semibold text-white transition-colors ${joined ? "bg-green-600" : ""}`}
                  style={joined ? undefined : { background: "var(--dir-accent)" }}
                >
                  {joined ? "Squaded up ✓" : "Squad up"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="mx-auto mt-6 text-center">
        <a
          href="#agency"
          className="inline-block rounded-full border border-[var(--color-line-soft)] px-6 py-3 text-sm transition-colors hover:border-[var(--color-accent)]"
        >
          Form a Squad in your Agency
        </a>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* ACADEMY — training                                                  */
/* ------------------------------------------------------------------ */
export function Academy() {
  const modules = [
    { n: "01", t: "Liquid Democracy 101", d: "How voting, delegation and recall actually work.", mins: 8, pct: 100, level: "Recruit" },
    { n: "02", t: "Found an Agency", d: "Start your own, or join the one on your street.", mins: 10, pct: 100, level: "Recruit" },
    { n: "03", t: "Run a Campaign", d: "Scope a job, price it, set the quorum it needs.", mins: 12, pct: 45, level: "Organizer" },
    { n: "04", t: "Stand a Squad", d: "Build a team of heroes around a mission.", mins: 15, pct: 0, level: "Organizer" },
    { n: "05", t: "Absorb & Return Power", d: "Take real authority — then hand it back.", mins: 18, pct: 0, level: "Leader" },
    { n: "06", t: "The Avatar & the Vision", d: "The founding vision, and the hand that guards it.", mins: 20, pct: 0, level: "Hero" },
  ];
  return (
    <section id="academy" className="section" style={accent("#FFE600")}>
      <SectionHead
        brand="cult"
        label="Fire sigil"
        name="The Academy"
        tagline="Become a hero, module by module."
        blurb="Short lessons that turn a recruit into an organizer. Finish one, unlock the next — this is where the forging happens."
      />
      <div className="mx-auto w-full max-w-3xl space-y-3">
        {modules.map((m) => (
          <div key={m.n} className="landing-card flex items-center gap-4 p-4 text-left">
            <span className="font-mono text-sm" style={{ color: "var(--dir-accent)" }}>
              {m.n}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-3">
                <h3 className="truncate font-semibold text-text">{m.t}</h3>
                <span className="shrink-0 font-mono text-[10px] text-[var(--color-caption)]">
                  {m.mins} MIN
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">{m.d}</p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${m.pct}%`, background: "var(--dir-accent)" }}
                />
              </div>
            </div>
            <div className="shrink-0 text-right">
              <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--color-caption)]">
                {m.level}
              </span>
              <button
                className={`mt-1 rounded-full px-4 py-1.5 text-xs font-semibold ${m.pct === 100 ? "border border-[var(--color-line-soft)] text-[var(--color-text-muted)]" : "text-white"}`}
                style={m.pct === 100 ? undefined : { background: "var(--dir-accent)" }}
              >
                {m.pct === 100 ? "Revisit" : m.pct > 0 ? "Resume" : "Start"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
