import MeyCultEye from "./MeyCultEye";
import MeyWordmark from "./MeyWordmark";
import MeyLaunchButton from "./MeyLaunchButton";
import MeyUnveilRibbon from "./MeyUnveilRibbon";

const STEPS = [
  {
    n: "1",
    t: "Speak a prophecy",
    d: "Stake any amount of any of the seven coins — and lock the cult you play with.",
  },
  {
    n: "2",
    t: "Walk the dungeon",
    d: "A roguelike run through your cult's dungeon. Every oracle's run builds the room.",
  },
  {
    n: "3",
    t: "Vote the split",
    d: "When the room fills, voting commences — the winning cult decides the split.",
  },
];

/**
 * MeyCultHero — eye, wordmark, the fortune tagbox, the CTA, and the
 * 3-step prophecy loop. v3 canon: stake, walk, vote.
 */
export default function MeyCultHero() {
  return (
    <section
      id="hero"
      className="relative z-10 mx-auto flex min-h-0 w-full max-w-[1200px] flex-col items-center justify-start px-6 pb-16 pt-0 text-center sm:min-h-[calc(100dvh-66px)] sm:justify-center sm:pt-2"
    >
      <div className="relative flex flex-col items-center">
        <div
          className="absolute"
          style={{
            width: "450px",
            height: "400px",
            background:
              "radial-gradient(circle at 50% 40%, rgba(255,230,0,0.08) 0%, transparent 70%)",
            filter: "blur(80px)",
            top: "-70px",
          }}
        />
        <div
          className="absolute"
          style={{
            width: 0,
            height: 0,
            borderLeft: "260px solid transparent",
            borderRight: "260px solid transparent",
            borderBottom: "320px solid rgba(255,230,0,0.05)",
            filter: "blur(50px)",
            top: "-40px",
          }}
        />
        <div className="relative scale-[0.85] sm:scale-100">
          <div className="w-[350px] max-w-[90vw]">
            <MeyCultEye fluid />
          </div>
        </div>
      </div>

      <div className="relative -mt-10 text-[6.5rem] leading-none tracking-wider sm:-mt-2 sm:text-[8rem]">
        <MeyWordmark />
      </div>

      <div className="relative z-10 -mt-5 sm:-mt-7">
        <span
          className="inline-block -rotate-3 whitespace-nowrap px-6 py-2.5 text-2xl font-bold uppercase tracking-[0.15em] sm:px-5 sm:py-2 sm:text-[1.75rem]"
          style={{
            fontFamily: "var(--font-heading)",
            background: "#ffe600",
            color: "#1a0b0b",
            border: "2px solid #1a0b0b",
            boxShadow: "4px 4px 0 #1a0b0b",
          }}
        >
          Fortune from Prophecy
        </span>
      </div>
      <p className="mt-5 max-w-md text-base font-medium text-text">
        Stake a prophecy. Walk the dungeon. Vote the split.
      </p>
      <div className="mt-5">
        <MeyLaunchButton />
      </div>
      <div className="mt-4">
        <MeyUnveilRibbon />
      </div>
      <p className="mt-5 max-w-md text-xs text-text-muted">
        AI-seeded prediction markets, reimagined as an RPG on Base L2.
      </p>
      <p className="mt-2 text-[11px] tracking-wide text-text-muted">
        Seven cults · seven coins · one prophecy
      </p>

      <div className="mt-10 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.n} className="meycult-landing-card p-4 text-center">
            <div
              className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold"
              style={{
                border: "2px solid var(--color-accent)",
                color: "var(--color-accent)",
              }}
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
