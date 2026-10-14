const STEPS = [
  {
    n: "1",
    t: "Find the prophecy",
    d: "Browse the market shaped like Polymarket. Every quest has a location — pick your question.",
  },
  {
    n: "2",
    t: "Lock three seals",
    d: "Build, choose your cult, wager any coin. Lock it in: nothing unlocks after, nothing changes sides.",
  },
  {
    n: "3",
    t: "The leader resolves",
    d: "The first-come cult leader sets the resolution. The pot splits — win and level up, lose and feed it.",
  },
];

/**
 * MeyCultSteps — the how-it-plays loop, three beats. Lives below the
 * seven-seals selection so the cult picker comes first and the loop explains
 * what the picker feeds.
 */
export default function MeyCultSteps() {
  return (
    <section
      aria-label="How it plays"
      className="relative z-10 mx-auto w-full max-w-[1000px] px-6 pb-6 pt-8"
    >
      <p
        className="text-center uppercase tracking-[0.25em] text-text-muted"
        style={{ fontFamily: "var(--font-mono)", fontSize: "10px" }}
      >
        How it plays
      </p>
      <div className="mt-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.n} className="meycult-landing-card p-4 text-center">
            <div
              className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold"
              style={{ border: "2px solid var(--color-accent)", color: "var(--color-accent)" }}
            >
              {s.n}
            </div>
            <h3
              className="text-sm font-bold uppercase tracking-wider text-text"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              {s.t}
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-text-muted">{s.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
