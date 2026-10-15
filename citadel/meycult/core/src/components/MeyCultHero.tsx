import MeyCultButton from "./MeyCultButton";
import MeyCultDownloadApp from "./MeyCultDownloadApp";
import MeyCultEye from "./MeyCultEye";
import MeyWordmark from "./MeyWordmark";
import MeyCountdown from "./MeyCountdown";

/**
 * MeyCultHero — eye, wordmark, the fortune tag, the unveil countdown, and the
 * register CTA with the sign-up bonus. The how-it-plays steps live below the
 * cult selection.
 */
export default function MeyCultHero({ authed = false }: { authed?: boolean }) {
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
        <div className="relative">
          <div className="w-[400px] max-w-[90vw]">
            <MeyCultEye fluid />
          </div>
        </div>
      </div>

      <div className="relative mt-2 text-[clamp(3rem,20vw,6.5rem)] leading-none tracking-wider sm:-mt-2 sm:text-[8rem]">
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

      <div className="mt-7">
        <MeyCountdown />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {!authed && (
          <a href="/occult/initiate" className="meycult-button meycult-button--accent meycult-button--lg">
            <span
              style={{
                fontFamily: "var(--font-heading)",
                fontWeight: 700,
                fontSize: "1.4rem",
                lineHeight: 1.1,
                textTransform: "uppercase",
                letterSpacing: "0.12em",
              }}
            >
              Initiate
            </span>
          </a>
        )}
        <MeyCultDownloadApp />
      </div>
      <p className="mt-2 max-w-md text-[11px] text-text-muted">
        Install the app for <span className="text-accent">+222 bonus cult coin</span>.
      </p>
      <p className="mt-4 max-w-md text-sm text-text">
        Register for Early Access — start with{" "}
        <span className="text-accent">222 cult coins + 2 booster packs</span>.
      </p>
      <p className="mt-3 max-w-md text-xs text-text-muted">
        Gamified Prediction Markets on Blockchain
      </p>
    </section>
  );
}
