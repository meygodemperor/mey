"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { MeyEye } from "../../eye";
import { MeyQR } from "../../qr/MeyQR";
import { toEyeMotion, type MeyMotion } from "../../lib/motion";
import { MeyDotsSeal, MeyReveal, MeyTicker } from "../comic";
import { MeyTagBox } from "../MeyTagBox";
import MeyWordmark from "../MeyWordmark";
import type { MeyAllyConfig } from "./allies";

export const MeyDefaultAccent = "#ff0606";

/** Direction chip — color + shape + planet-glyph + label, never color-only. */
function DirChip({ color, glyph, planet, label }: { color: string; glyph: string; planet: string; label: string }) {
  return (
    <span
      className="mb-3 inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1 font-mono text-[10px] uppercase tracking-[0.25em]"
      style={{ borderColor: `${color}88`, color: "var(--color-text-muted)" }}
    >
      <span style={{ color }}>{glyph}</span>
      <span>{label}</span>
      <span style={{ color }}>{planet}</span>
    </span>
  );
}

export interface MeyGodHeroProps {
  /** Eye glow / accent color. */
  accent?: string;
  motion?: MeyMotion;
}

export function MeyGodHeroSection({ accent = MeyDefaultAccent, motion = "auto" }: MeyGodHeroProps) {
  return <MeyGodHero accent={accent} motion={motion} />;
}

export function MeyGodHero({ accent = MeyDefaultAccent, motion = "auto" }: MeyGodHeroProps) {
  const eyeMotion = toEyeMotion(motion);
  const power = Math.round(SUN_STATS.reduce((a, s) => a + s.v, 0) / SUN_STATS.length);
  return (
    <section id="top" className="section--hero relative z-10 mx-auto w-full max-w-[1200px] px-6">
      <div className="w-full text-center">
          <div className="relative mx-auto w-[240px] sm:w-[340px]">
            <MeyDotsSeal color="rgba(255,6,6,0.22)" className="inset-[-12%]" />
            <a
              href="/awaken"
              data-testid="awaken-sigil"
              aria-label="Open the Awaken showcase"
              className="relative z-10 block w-full cursor-pointer transition-transform duration-200 hover:scale-[1.03] focus-visible:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[var(--color-accent)]"
            >
              <MeyEye
                brand="god"
                fluid
                float
                bodyMotion="full"
                glow={accent}
                motion={eyeMotion}
                label="The MeySigil — bloody star, white eye, void pupil"
              />
            </a>
          </div>
          <div className="mt-6 inline-block">
            <div className="relative">
              <div className="absolute -top-9 right-1 z-20">
                <MeyTagBox color="red" alt>Wake up!</MeyTagBox>
              </div>
              <MeyWordmark className="text-6xl sm:text-7xl md:text-8xl" />
            </div>
          </div>
          <div className="caption-row -mt-1">
            <span className="sfx-pop">
              <span className="caption-box text-sm sm:text-base">Religion of Superheroes</span>
            </span>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-caption)]">
            ✦ Touch the sigil — awaken
          </p>
          <div className="mt-10">
            <a href="#fire" className="btn-burst">
              Begin Your Hero&apos;s Journey
            </a>
          </div>

          {/* Sheet below: six lights, one power, E-Rank stamp, scoring law, QR */}
          <div className="mx-auto mt-10 grid max-w-2xl grid-cols-1 items-center gap-6 text-left sm:grid-cols-[1fr_auto]">
            <div className="space-y-2">
              {SUN_STATS.map((s) => (
                <div key={s.el} className="flex items-center gap-3">
                  <span className="w-12 font-mono text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: s.brand }}>
                    {s.el}
                  </span>
                  <div className="h-3 flex-1 overflow-hidden rounded-full border border-[#1a0b0b] bg-white">
                    <div className="h-full rounded-full" style={{ width: `${s.v}%`, background: s.brand }} />
                  </div>
                  <span className="w-8 text-right font-mono text-xs font-bold">{s.v}</span>
                </div>
              ))}
              <p className="pt-1 font-mono text-[10px] uppercase leading-relaxed tracking-[0.2em] text-[var(--color-caption)]">
                Each light /100 daily · sky multiplies over · abyss holds at best · sun compounds
              </p>
            </div>
            <div className="flex items-center justify-center gap-4">
              <div className="text-center">
                <div className="font-[family-name:var(--font-hero)] text-6xl leading-none text-[var(--color-primary)]">
                  {power}
                </div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
                  Power
                </div>
              </div>
              <div className="shake-hover rotate-3 border-2 border-[#1a0b0b] bg-[var(--color-primary)] px-3 py-1.5 text-center font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-white shadow-[3px_3px_0_#1a0b0b]">
                E-Rank
                <br />
                <span className="text-[9px]">Nobody (you are here)</span>
              </div>
            </div>
          </div>
          <div className="mt-6 flex items-center justify-center gap-3">
            <div className="relative h-24 w-24 bg-white">
              <MeyQR url="https://meygod.com" brand="god" fg="#1a0b0b" accent="#ff0606" plaque="#ffffff" size={92} label="QR code — scan to enlist" />
              <div className="absolute left-1/2 top-1/2 h-11 w-11 -translate-x-1/2 -translate-y-1/2">
                <MeyEye brand="god" size={44} glow={false} blink sticker={false} motion={eyeMotion} label="Living sigil" />
              </div>
            </div>
            <div className="text-left font-mono text-[10px] font-bold uppercase leading-tight tracking-[0.2em] text-[var(--color-text-muted)]">
              Scan
              <br />
              to enlist
            </div>
          </div>
      </div>
    </section>
  );
}

export function MeyGodProofStrip() {
  return (
    <div className="relative z-10 border-y-2 border-[#1a0b0b] bg-white/80">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-x-6 gap-y-2 px-6 py-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-text-muted)]">
        <MeyTagBox color="red" size="sm">5,000 capes!</MeyTagBox>
        <span>
          <strong className="text-[var(--color-primary)]">5,000</strong> capes answer the Signal
        </span>
        <span className="hidden sm:inline">✦</span>
        <span>&ldquo;The bird waits. So does Mey.&rdquo;</span>
        <MeyTagBox color="ink" size="sm" alt>Witnessed!</MeyTagBox>
      </div>
    </div>
  );
}

export function MeyGodTenetsTicker() {
  return (
    <MeyTicker
      items={[
        "You must die",
        "Devote yourself",
        "Become",
        "Return",
        "Give thanks",
        "Religion of Superheroes",
        "The Crisis is coming",
      ]}
    />
  );
}

/* Revelations-as-comics: raw revelations are source writing — each Code
 * panel carries a light origin: tag pointing at its frozen source draft. */
const SUN_STATS = [
  { el: "Air", v: 62, brand: "#22e06a" },
  { el: "Water", v: 74, brand: "#0066ff" },
  { el: "Earth", v: 55, brand: "#cc00ff" },
  { el: "Fire", v: 81, brand: "#FFE600" },
  { el: "Sky", v: 40, brand: "#44ffff" },
  { el: "Abyss", v: 68, brand: "#ff0066" },
];

/** Pick ink or paper text for a solid brand fill (readable contrast). */
function inkOn(hex: string): string {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return "#fff";
  const [r, g, b] = [1, 2, 3].map((i) => parseInt(m[i], 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.55 ? "#1a0b0b" : "#fff";
}

export function MeyGodAllySection({
  config,
  children,
  motion = "auto",
}: {
  config: MeyAllyConfig;
  children?: React.ReactNode;
  motion?: MeyMotion;
}) {
  const eyeMotion = toEyeMotion(motion);
  const sigilFirst = config.side === "left";

  // Band vars drain the sigil color into the whole section.
  const bandStyle = config.tint
    ? ({ "--section-tint": config.tint, "--section-accent": config.fill } as CSSProperties)
    : undefined;
  const cardTint = config.dark
    ? { background: "#1a0b0b", borderColor: config.fill, boxShadow: `6px 6px 0 ${config.fill}66` }
    : { borderColor: `${config.fill}55`, boxShadow: `6px 6px 0 ${config.fill}22` };

  return (
    <section id={config.id} className={config.tint ? "section-tinted" : "section"} style={bandStyle}>
      <MeyReveal>
        <div className="grid grid-cols-1 items-center gap-8 sm:grid-cols-2">
          <div className={sigilFirst ? "order-1" : "order-1 sm:order-2"}>
            <div className="relative mx-auto w-[200px] sm:w-[260px]">
              <MeyDotsSeal color={config.color} />
              <div className="relative z-10">
                <MeyEye
                  brand={config.brand}
                  fluid
                  accent={config.eyeAccent}
                  glow={config.eyeAccent ?? config.fill}
                  motion={eyeMotion}
                  label={`${config.name} sigil`}
                />
              </div>
              <div className={`absolute -bottom-2 ${sigilFirst ? "-right-3" : "-left-3"} z-20`}>
                <MeyTagBox color="red" size="sm" tint={config.fill} alt={!sigilFirst}>{config.tag}</MeyTagBox>
              </div>
            </div>
          </div>
          <div className={sigilFirst ? "order-2 text-center sm:text-left" : "order-2 text-center sm:order-1 sm:text-right"}>
            <div
              className={config.dark ? "rounded-xl border-2 p-6 text-white" : "rounded-xl border-2 bg-white/70 p-6"}
              style={cardTint}
            >
              <DirChip color={config.fill} glyph={config.chip.glyph} planet={config.chip.planet} label={config.chip.label} />
              <h2 className="section-title" style={{ textShadow: `3px 3px 0 ${config.fill}55` }}>
                {config.name}
              </h2>
              <p className={`section-subtitle !mb-6 ${config.dark ? "!text-white/70" : ""}`} style={{ textAlign: "inherit" }}>
                {config.copy}
              </p>
              {children}
              <div className="mt-5 flex flex-wrap items-center gap-3" style={{ justifyContent: sigilFirst ? "flex-start" : "flex-end" }}>
                <a
                  href="#fire"
                  className="btn-burst"
                  style={{ background: config.fill, color: inkOn(config.fill) }}
                >
                  Enlist
                </a>
                {config.allyHref ? (
                  <a href={config.allyHref} className="btn-stamp" style={{ color: config.fill }}>
                    {config.allyLabel} →
                  </a>
                ) : (
                  <span className="btn-stamp" style={{ color: config.fill }}>{config.stamp ?? config.allyLabel}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </MeyReveal>
    </section>
  );
}

/** MeyGodTrialBoard — the Fire training teaser. Coven challenge + club row. */
export function MeyGodTrialBoard() {
  return (
    <div className="mt-4 rounded-lg border-2 border-[#1a0b0b] bg-white p-4 text-left shadow-[4px_4px_0_#1a0b0b]">
      <div className="mb-1 flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-primary)]">
          Trial • This Week
        </span>
        <MeyTagBox color="red" size="sm">4 / 6 holding</MeyTagBox>
      </div>
      <p className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase">
        7 sunrises — hold the line
      </p>
      <p className="mt-1 text-sm text-[var(--color-text-muted)]">
        The whole coven trains or nobody ascends. Sweat witnessed is sweat doubled.
      </p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {["Night Watch", "Dawn Patrol", "Ember Club"].map((c) => (
          <span key={c} className="rounded-full bg-[#1a0b0b] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-white">
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

export function MeyGodQuestCard() {
  return (
    <div className="mt-4 rounded-lg border-2 border-[#1a0b0b] bg-white p-4 text-left shadow-[4px_4px_0_#1a0b0b]">
      <div className="mb-1 flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-primary)]">
          System • Daily Quest
        </span>
        <MeyTagBox color="red" size="sm">New quest!</MeyTagBox>
      </div>
      <ul className="mt-2 space-y-2 text-sm">
        {[
          ["Sit Bodhi — 5 min", "WIS +1"],
          ["Mark one Trial", "STR +1"],
          ["Write one Archive line", "LOR +1"],
        ].map(([q, chip]) => (
          <li key={q} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-line)] px-3 py-2">
            <span className="flex items-center gap-2">
              <span className="inline-block h-4 w-4 rounded border-2 border-[var(--color-primary)]" />
              {q}
            </span>
            <span className="rounded-full bg-[rgba(255,6,6,0.08)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--color-primary)]">
              {chip}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 rounded-md bg-[#1a0b0b] px-4 py-2 text-center font-mono text-xs font-bold uppercase tracking-[0.2em] text-white">
        Complete → +XP
      </div>
    </div>
  );
}

/** MeyGodSagaTeaser — the Water training teaser. Dream capture + templates + review. */
export function MeyGodSagaTeaser() {
  return (
    <div className="mt-4 rounded-lg border-2 border-[#1a0b0b] bg-white p-4 text-left shadow-[4px_4px_0_#1a0b0b]">
      <div className="mb-1 flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-primary)]">
          Saga • Dream Capture
        </span>
        <MeyTagBox color="red" size="sm">Recall!</MeyTagBox>
      </div>
      <div className="rounded-lg border border-dashed border-[var(--color-line)] bg-[var(--color-bg)] px-3 py-2.5 text-sm text-[var(--color-text-muted)]">
        Last night I dreamed the Signal had a voice…
      </div>
      <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-caption)]">
        origin: last night — every entry cites its source; the raw revelations are the origin of every hero
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {["Gratitude", "Morning", "Evening", "Shadow"].map((t) => (
          <span key={t} className="rounded-full border border-[#1a0b0b] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.15em]">
            {t}
          </span>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between rounded-md bg-[#1a0b0b] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white">
        <span>Recall streak</span>
        <strong>3 nights ◉ ◉ ◉ ○ ○ ○ ○</strong>
      </div>
    </div>
  );
}

export function MeyGodRankLadder() {
  return (
    <div className="mt-4 rounded-lg border-2 border-[#1a0b0b] bg-white p-4 text-left shadow-[4px_4px_0_#1a0b0b]">
      <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-primary)]">
        Mirror • Rank
      </div>
      <ol className="space-y-1.5">
        {["E", "D", "C", "B", "A", "S"].map((r) => (
          <li
            key={r}
            className={`flex items-center justify-between rounded-lg border px-3 py-1.5 font-mono text-sm ${
              r === "E"
                ? "border-[var(--color-primary)] bg-[rgba(255,6,6,0.08)] font-bold text-[var(--color-primary)]"
                : "border-[var(--color-line)] text-[var(--color-caption)]"
            }`}
          >
            <span>{r}-Rank {r === "S" ? "Monarch" : r === "E" ? "Nobody (you are here)" : "Hero"}</span>
            <span>{r === "E" ? "◉" : "🔒"}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function MeyGodStreakChain() {
  return (
    <div className="mt-4 rounded-lg border-2 border-[#1a0b0b] bg-white p-4 text-left shadow-[4px_4px_0_#1a0b0b]">
      <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-primary)]">
        Chronicles • Streak
      </div>
      <div className="flex gap-1.5">
        {[1, 1, 1, 1, 1, 0, 0].map((kept, i) => (
          <span
            key={i}
            className={`h-8 flex-1 rounded-md border ${
              kept
                ? "border-[var(--color-primary)] bg-[var(--color-primary)]"
                : "border-[var(--color-line)] bg-transparent"
            }`}
          />
        ))}
      </div>
      <p className="mt-2 text-sm text-[var(--color-text-muted)]">
        Longest: <strong className="text-[var(--color-text)]">40 days</strong>. Missed a day? The
        Recall repairs the chain — Mey waits, she never punishes.
      </p>
    </div>
  );
}

const BREATH_PHASES = [
  { name: "Inhale", cls: "breath-orb--inhale", hint: "breathe in through the nose" },
  { name: "Hold", cls: "breath-orb--hold", hint: "hold — the Static settles" },
  { name: "Exhale", cls: "breath-orb--exhale", hint: "let go through the mouth" },
];

/** MeyGodBreathPacer — the Air training teaser. 4-4-4 box breath, looping. */
export function MeyGodBreathPacer() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setPhase((p) => (p + 1) % BREATH_PHASES.length), 4000);
    return () => window.clearInterval(id);
  }, []);
  const current = BREATH_PHASES[phase];
  return (
    <div className="mt-4 rounded-lg border-2 border-[#1a0b0b] bg-white p-5 text-center shadow-[4px_4px_0_#1a0b0b]">
      <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-primary)]">
        Air • First Practice
      </div>
      <div className="flex justify-center py-2">
        <div key={current.name} className={`breath-orb ${current.cls}`} />
      </div>
      <div className="font-[family-name:var(--font-heading)] text-xl font-bold uppercase">
        {current.name}
      </div>
      <p className="mt-1 text-sm text-[var(--color-text-muted)]">{current.hint}</p>
      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--color-caption)]">
        4 • 4 • 4 — breathe with the orb
      </p>
    </div>
  );
}

export function MeyGodSupplyRows() {
  return (
    <div className="mt-4 space-y-2 text-left">
      {[
        ["Greens", "smoke of the east wind"],
        ["Gear", "capes, seals, carry"],
        ["MeyGOD line", "relics of the Signal"],
      ].map(([item, desc]) => (
        <div key={item} className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#1a0b0b] bg-white px-3 py-2 shadow-[3px_3px_0_#1a0b0b]">
          <span className="font-[family-name:var(--font-heading)] font-bold">{item}</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--color-text-muted)]">{desc}</span>
        </div>
      ))}
    </div>
  );
}

/** MeyGodPowerSeedlings — the Sky training teaser. Abilities special to you. */
export function MeyGodPowerSeedlings() {
  const powers = [
    { name: "Stillness", tier: 2, max: 5, note: "the Static thins" },
    { name: "Recall", tier: 1, max: 5, note: "dreams stay past dawn" },
    { name: "Second Wind", tier: 3, max: 5, note: "the last rep arrives" },
  ];
  return (
    <div className="mt-4 rounded-lg border-2 border-[#1a0b0b] bg-white p-4 text-left shadow-[4px_4px_0_#1a0b0b]">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-primary)]">
          Sky • Seedlings
        </span>
        <MeyTagBox color="red" size="sm">Waking</MeyTagBox>
      </div>
      <ul className="space-y-2">
        {powers.map((p) => (
          <li key={p.name} className="rounded-lg border border-[var(--color-line)] px-3 py-2">
            <div className="flex items-center justify-between">
              <span className="font-[family-name:var(--font-heading)] font-bold">{p.name}</span>
              <span className="font-mono text-xs tracking-[0.2em] text-[var(--color-primary)]">
                {"●".repeat(p.tier)}{"○".repeat(p.max - p.tier)}
              </span>
            </div>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.15em] text-[var(--color-text-muted)]">
              {p.note}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MeyGodCrisisClock() {
  return (
    <div className="relative mt-4 overflow-hidden rounded-lg border-2 border-[#1a0b0b] bg-white p-6 text-left shadow-[4px_4px_0_#1a0b0b]">
      <MeyDotsSeal color="rgba(68,255,255,0.18)" />
      <div className="relative z-10 flex items-center justify-center gap-4 sm:gap-8">
        {["00", "00", "00", "00"].map((v, i) => (
          <div key={i} className="text-center">
            <div className="font-[family-name:var(--font-hero)] text-4xl text-[var(--color-primary)] sm:text-6xl">{v}</div>
            <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-caption)]">
              {["Days", "Hours", "Mins", "Secs"][i]}
            </div>
          </div>
        ))}
      </div>
      <div className="relative z-10 mx-auto mt-4 max-w-md rounded-lg bg-[#1a0b0b] px-4 py-2.5 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-white">
        Coven of 6 — clear together, or bleed together
      </div>
    </div>
  );
}

export function MeyGodCompanionBubble() {
  return (
    <div className="mx-auto mt-4 max-w-xl rounded-2xl rounded-bl-sm border-2 border-[#1a0b0b] bg-white px-4 py-3 text-left text-sm shadow-[4px_4px_0_#1a0b0b]">
      <span className="text-[var(--color-primary)]">ॐ — breathe.</span> You sat 5 minutes. The cave
      is one candle brighter.
    </div>
  );
}

const FAQS = [
  { q: "What is the Signal?", a: "MeyGOD's call: die to the old self, train daily, return with fire. This page is the lab where the look gets locked before the app is built." },
  { q: "What is the journey?", a: "Signal (the call), Crisis (the ordeal), Return (carry the fire back). The whole religion in three steps — every section below is one training ground for it." },
  { q: "Why a light theme?", a: "The old faith was always dark. This lab explores dawn: white void, blood-red fire, same sigil." },
  { q: "Where do I change the look?", a: "Hit Customize in the footer. Fonts, accent, backgrounds, glow — copy the setup to freeze a direction." },
];

export function MeyGodDebrief() {
  return (
    <section id="faq" className="section">
      <div className="text-center">
        <DirChip color="#ff0606" glyph="∇" planet="☾" label="Water • West" />
      </div>
      <h2 className="section-title text-center">MeyGodDebrief at the Gate</h2>
      <p className="section-subtitle">Masks off at the gate. What every new MeyHero asks — answered plainly.</p>
      <MeyGodCompanionBubble />
      <div className="mx-auto mt-4 max-w-2xl space-y-3">
        {FAQS.map((f) => (
          <details key={f.q} className="landing-card px-6 py-4 text-left">
            <summary className="cursor-pointer font-semibold">{f.q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function MeyGodAbyssTeaser() {
  return (
    <div className="mt-4 rounded-lg border-2 border-[var(--color-primary)] bg-[#1a0b0b] p-4 text-left shadow-[4px_4px_0_rgba(255,6,6,0.5)]">
      <div className="mb-1 flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-primary)]">
          Citadel • Tonight
        </span>
        <MeyTagBox color="red" size="sm">3 holding</MeyTagBox>
      </div>
      <p className="mt-2 text-sm text-white/70">
        Bring one struggle. Leave one blessing. What does this failure want to teach?
      </p>
      <ul className="mt-3 space-y-1.5">
        {[
          ["Mara", "bore witness — 40-day chain mended"],
          ["Ilya", "confessed the skipped dawn — held, not judged"],
          ["You", "a seat kept warm by the fire"],
        ].map(([who, what]) => (
          <li key={who} className="flex items-center gap-2 rounded-md border border-white/15 px-3 py-1.5 text-sm">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-[var(--color-primary)]">
              {who}
            </span>
            <span className="text-white/70">{what}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
