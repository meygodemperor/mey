import { MeyEye } from "@meygod/core";
import { MEY_CULTS } from "../cults";

/** Eye-strip order for this section (not the canon order). */
const EYE_ORDER = ["cross", "illuminati", "masonry", "god", "way", "mandala", "void"];
const EYES = EYE_ORDER.map((id) => MEY_CULTS.find((c) => c.id === id) ?? MEY_CULTS[0]);

const BEATS = [
  {
    t: "Find the prophecy",
    d: "Browse markets shaped like Polymarket. Every quest has a location — pick your question.",
  },
  {
    t: "Build your hero",
    d: "Set tarot on your hero and socket your relics — the build you bring decides how the quest plays.",
  },
  {
    t: "Go on a quest",
    d: "Lock your build and cult, wager any coin, and play. Join first and you become the cult leader — and set the resolution.",
  },
  {
    t: "Reap the spoils",
    d: "Better builds and quest gamification tilt the split your way. Win and level up — lose and feed the pot.",
  },
];

/**
 * MeyCultInterlude — the "How it plays" section: eyebrow + title, the seven
 * eyes, the manifesto line, then the four steps. Sits between the hero and
 * the seven cult sections.
 */
export default function MeyCultInterlude() {
  return (
    <section
      aria-label="How it plays"
      className="relative z-10 w-full border-y border-line/10 bg-black/30 px-6 py-16"
    >
      <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-8 text-center">
        <div className="flex items-center justify-center gap-2 sm:gap-4">
          {EYES.map((cult) => (
            <span key={cult.id} className="block w-8 sm:w-11" title={cult.name}>
              <MeyEye brand={cult.eye} fluid glow={false} label={cult.name} />
            </span>
          ))}
        </div>

        <p
          className="uppercase tracking-[0.25em] text-text-muted"
          style={{ fontFamily: "var(--font-mono)", fontSize: "10px" }}
        >
          Seven cults · seven cryptos
        </p>

        <h2
          className="text-3xl font-light uppercase tracking-[0.08em] text-white sm:text-4xl"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          How it plays
        </h2>

        <p className="text-xl font-light leading-relaxed text-text-muted sm:text-2xl">
          Prediction markets are boring.{" "}
          <span className="text-white">We made them an MMORPG.</span>
        </p>

        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-4">
          {BEATS.map((b, i) => (
            <div key={b.t} className="meycult-landing-card p-4 text-left">
              <p
                className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3
                className="mt-1 text-sm font-bold uppercase tracking-wider text-text"
                style={{ fontFamily: "var(--font-heading)" }}
              >
                {b.t}
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-text-muted">{b.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
