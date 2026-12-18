import type { Metadata } from "next";
import Link from "next/link";
import { MeyButton, MeyEye, MeyWordmark } from "@meymatrix/ui";

export const metadata: Metadata = {
  title: "MeyHero League — Become the hero of your own life",
  description:
    "MeyHero League is a community of heroes working together to get better at being heroes — and to go and do good for our communities. Talk it out, strengthen your powers, go and do good. Founding circle now forming.",
  alternates: { canonical: "/league" },
};

/**
 * /league — the League's advertisement landing page (and the flyer's
 * precursor: hero copy, beats and details compress into the print flyer).
 * Evergreen: it advertises every gathering, not only the first.
 * WhatsApp target is a placeholder until the owner supplies the number.
 */
const WHATSAPP_HREF = "https://wa.me/"; // TODO(owner): real League WhatsApp link

const KICKER = "font-label text-[0.62rem] font-bold tracking-[0.22em] uppercase";
const H2 = "m-0 font-heading text-[clamp(1.8rem,4.5vw,3.1rem)] font-bold leading-[0.98] tracking-[-0.02em] text-balance";
const dim = { color: "var(--mey-text-muted)" } as const;

function LeagueEye({ className = "w-[min(52vw,240px)]" }: { className?: string }) {
  return (
    <span className={`block ${className}`} aria-hidden="true">
      <MeyEye element="water" crop fluid label="MeyHero water eye" />
    </span>
  );
}

const BEATS = [
  {
    n: "01",
    t: "Talk it out",
    d: "Bring a real challenge. Leave with a tactic, a mission, and people who will ask how it went.",
  },
  {
    n: "02",
    t: "Strengthen your powers",
    d: "Courage, discipline, skills, endurance — small missions in daily life, reported back at every meeting.",
  },
  {
    n: "03",
    t: "Go and do good",
    d: "Service nights around the neighbourhood: clean-ups, care packs, and lending a hand where it is needed.",
  },
];

const RUN_STEPS = [
  { t: "Introduce", d: "Light and short — name, and what’s on your mind. Passing is always allowed." },
  { t: "Game", d: "Seated, phones + screen, everyone plays. Low pressure, high laughter." },
  { t: "Talk", d: "Prompted discussion: real situations, problems in our lives, problems in our community." },
  { t: "Close", d: "This week’s hero move, spoken out loud — then we’ll ask how it went next time." },
];

const PROMPTS = [
  { t: "What would you do?", d: "Real situations from our own streets, talked through openly — no answers handed down." },
  { t: "What’s in the way?", d: "The things that make it hard to be a hero — in our lives, and out on our streets." },
  { t: "Where’s a hero move waiting?", d: "Small, concrete actions available this week. No memory required — just the week ahead." },
];

const FAQ = [
  { q: "Do I need to prepare anything?", a: "No. Bring yourself, show up honest, and take part as much or as little as you like on the night." },
  { q: "Do I have to speak?", a: "No. Passing is always allowed — in every round, with no explanation needed." },
  { q: "Is it religious, political, or a business?", a: "None of those. It’s a community group: talk, games, training and service." },
  { q: "Does it cost anything?", a: "No. The League is free to attend." },
  { q: "Who can come?", a: "Anyone who wants to grow into being a hero in their own life. Men and women, all welcome." },
  { q: "I don’t feel very heroic yet.", a: "That’s the point. This is a place to grow — not a club for people who have already arrived." },
];

export default function LeaguePage() {
  return (
    <div className="mx-auto w-full max-w-[1100px] px-5 pb-24 sm:px-8">
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="flex flex-col items-center pt-20 text-center sm:pt-36">
        <LeagueEye className="w-[min(52vw,240px)] md:w-[clamp(380px,52vh,680px)]" />
        <MeyWordmark element="water" className="mt-6 justify-center text-[clamp(2rem,6vw,3.6rem)] md:text-[clamp(3rem,7vw,5.25rem)]" />
        <span
          className="mt-1 inline-block border px-3 py-[3px]"
          style={{
            borderColor: "var(--mey-accent)",
            background: "var(--mey-accent)",
            color: "var(--mey-accent-ink)",
          }}
        >
          <span
            className="font-heading text-[clamp(1.3rem,3.2vw,2.1rem)] font-semibold leading-none tracking-[0.38em] uppercase md:text-[clamp(2rem,4vw,3rem)]"
            style={{ marginRight: "-0.38em" }}
          >
            League
          </span>
        </span>
        <p className="mt-6 text-[1.15rem] font-semibold" style={{ color: "var(--mey-accent)" }}>
          Become the hero of your own life
        </p>
        <p className="mt-3 max-w-[46ch] leading-[1.65]" style={dim}>
          A founding circle now forming. No capes. No perfection. All welcome.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <MeyButton href={WHATSAPP_HREF}>Join the League on WhatsApp</MeyButton>
          <Link
            href="/presentations/introduction"
            className="font-label text-[0.62rem] font-bold tracking-[0.18em] uppercase underline underline-offset-4"
            style={{ color: "var(--mey-accent)" }}
          >
            See how a first night runs →
          </Link>
        </div>
      </section>

      {/* ── What this is ─────────────────────────────────── */}
      <section className="mx-auto mt-24 flex max-w-[760px] flex-col items-center text-center">
        <LeagueEye />
        <p className={`${KICKER} mt-6`} style={{ color: "var(--mey-accent)" }}>What this is</p>
        <h2 className={`${H2} mt-4`}>A community of heroes, working together</h2>
        <p className="mt-6 max-w-[56ch] leading-[1.7]" style={dim}>
          We meet every few weeks to get better at being heroes — and to go and do good for our
          communities and the people in our lives. We talk through the things that make it hard to
          be a hero, and the tough times we’re going through. We play games and back each other.
          Crew feel, open to all.
        </p>
        <p className="mt-8 max-w-[46ch] text-[1.05rem] font-semibold leading-[1.6]">
          No one is coming to save the hero. The hero saves himself — but he does not go it alone.
        </p>
      </section>

      {/* ── The three beats ──────────────────────────────── */}
      <section className="mt-24">
        <div className="flex flex-col items-center text-center">
          <LeagueEye />
          <p className={`${KICKER} mt-6`} style={{ color: "var(--mey-accent)" }}>What we do</p>
          <h2 className={`${H2} mt-4`}>Three beats, every gathering</h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {BEATS.map((b) => (
            <article
              key={b.n}
              className="border p-6 text-left"
              style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface)" }}
            >
              <p className="m-0 font-heading text-[0.8rem] font-bold tracking-[0.2em]" style={{ color: "var(--mey-accent)" }}>
                {b.n}
              </p>
              <h3 className="m-0 mt-3 font-heading text-[1.35rem] font-bold leading-tight">{b.t}</h3>
              <p className="mt-3 leading-[1.65]" style={dim}>{b.d}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── How a gathering runs ─────────────────────────── */}
      <section className="mx-auto mt-24 max-w-[760px] text-center">
        <LeagueEye />
        <p className={`${KICKER} mt-6`} style={{ color: "var(--mey-accent)" }}>The evening circle</p>
        <h2 className={`${H2} mt-4`}>How a gathering runs</h2>
        <ol className="m-0 mt-10 flex list-none flex-col gap-3 p-0 text-left">
          {RUN_STEPS.map((s, i) => (
            <li
              key={s.t}
              className="flex gap-4 border p-5"
              style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface)" }}
            >
              <span className="font-heading text-[1.1rem] font-bold" style={{ color: "var(--mey-accent)" }}>
                {i + 1}
              </span>
              <span>
                <strong className="font-heading">{s.t}</strong>
                <span className="block mt-1 leading-[1.6]" style={dim}>{s.d}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-sm" style={dim}>
          Every second week, in the evening. Passing is always allowed — what’s shared here stays here.
        </p>
      </section>

      {/* ── Real talk, prompted ──────────────────────────── */}
      <section className="mt-24">
        <div className="flex flex-col items-center text-center">
          <LeagueEye />
          <p className={`${KICKER} mt-6`} style={{ color: "var(--mey-accent)" }}>Real talk, prompted</p>
          <h2 className={`${H2} mt-4`}>No recall required</h2>
          <p className="mt-5 max-w-[52ch] leading-[1.7]" style={dim}>
            Nobody has to dig up their life story on demand. The screen prompts, the room talks.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {PROMPTS.map((p) => (
            <article
              key={p.t}
              className="border p-6 text-left"
              style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface)" }}
            >
              <h3 className="m-0 font-heading text-[1.2rem] font-bold leading-tight">{p.t}</h3>
              <p className="mt-3 leading-[1.65]" style={dim}>{p.d}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── FAQ ──────────────────────────────────────────── */}
      <section className="mx-auto mt-24 max-w-[760px]">
        <div className="flex flex-col items-center text-center">
          <LeagueEye />
          <p className={`${KICKER} mt-6`} style={{ color: "var(--mey-accent)" }}>First-timer FAQ</p>
          <h2 className={`${H2} mt-4`}>Before you come</h2>
        </div>
        <div className="mt-10 flex flex-col gap-3">
          {FAQ.map((f) => (
            <details
              key={f.q}
              className="border p-5"
              style={{ borderColor: "var(--mey-line)", background: "var(--mey-surface)" }}
            >
              <summary className="cursor-pointer font-heading text-[1.02rem] font-bold">{f.q}</summary>
              <p className="mt-3 leading-[1.65]" style={dim}>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── Closing CTA ──────────────────────────────────── */}
      <section id="join" className="mx-auto mt-24 flex max-w-[760px] flex-col items-center scroll-mt-24 text-center">
        <LeagueEye />
        <h2 className={`${H2} mt-6`}>Become the hero of your own life</h2>
        <p className="mt-5 max-w-[48ch] leading-[1.7]" style={dim}>
          The founding circle is forming now. Say the word on WhatsApp and we’ll send you the
          next gathering’s details.
        </p>
        <div className="mt-8">
          <MeyButton href={WHATSAPP_HREF}>Join the League on WhatsApp</MeyButton>
        </div>
        <p className="mt-6 text-sm" style={dim}>
          No one is coming to save the hero. The hero saves himself — but he does not go it alone.
        </p>
      </section>
    </div>
  );
}
