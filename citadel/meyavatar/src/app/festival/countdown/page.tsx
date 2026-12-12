import type { Metadata } from "next";
import { MeyCountdown, MeyEye, MeyHeroWordmark, MeyShell } from "@meymatrix/ui";
import FestivalSticker from "@/components/FestivalSticker";
import { FESTIVAL, FESTIVAL_DAY } from "@/lib/festival";

export const metadata: Metadata = {
  title: "Countdown",
  description: `${FESTIVAL.short} opens ${FESTIVAL_DAY.line}.`,
  alternates: { canonical: "/festival/countdown" },
  robots: { index: false, follow: true },
};

/**
 * The countdown screen — nothing but the eye, the name, the day and the
 * clock. The shell is here for the ambient stage (rays, speedlines, the paper
 * ground) and the light ink; nav and footer are left out so it works full
 * screen on a projector at the venue or on a phone in someone's hand.
 *
 * The festival name sits in the canon caption sticker, rebuilt here (paper
 * box, ink frame, offset shadow, −6° tilt) at roughly 2.8× its hero size so
 * the countdown reads across a room, and tucked up into the wordmark.
 */
export default function CountdownPage() {
  return (
    <MeyShell theme="flare" skipLink={false}>
      <div className="flare-halftone flex min-h-[100dvh] flex-col items-center justify-center gap-[clamp(1rem,3.6vh,2rem)] px-[clamp(1.4rem,4vw,3rem)] py-[clamp(0.9rem,2.4vh,1.8rem)] text-center text-av-ink">
        <div className="flex w-full flex-col items-center">
          <div className="w-[clamp(210px,32vmin,380px)] max-w-[72vw]">
            <MeyEye element="sun" crop fluid label="MeyAvatar — the sun and the eye" />
          </div>

          <MeyHeroWordmark
            element="sun"
            className="mt-[clamp(0.6rem,1.6vh,1.1rem)] text-[clamp(3.2rem,9.6vmin,7.4rem)]"
            tag={`${FESTIVAL_DAY.day} ${FESTIVAL_DAY.month} ${FESTIVAL_DAY.year}`}
            caption={null}
          />

          <h1 className="sr-only">Superhero Festival</h1>

          <FestivalSticker className="-mt-[0.45em] text-[clamp(1rem,3.3vmin,2.6rem)]" />

          <p className="m-0 mt-[clamp(0.9rem,2.2vh,1.5rem)] font-heading text-[clamp(0.78rem,1.7vmin,1.1rem)] font-bold tracking-[0.14em] text-av-ink-soft uppercase">
            {FESTIVAL_DAY.range} · {FESTIVAL.venue.label}
          </p>

          <MeyCountdown
            element="sun"
            target={new Date(FESTIVAL.start)}
            label="the first MeyAvatar Superhero Festival"
            doneLabel="GATES OPEN"
            className="mt-[clamp(0.8rem,2.2vh,1.5rem)]"
          />
        </div>

        <p className="m-0 flex flex-wrap items-center justify-center gap-[0.6rem] font-heading text-[clamp(0.72rem,1.5vmin,1rem)] font-bold tracking-[0.14em] text-av-ink-faint uppercase">
          <a
            href="/festival"
            className="border-b-2 border-av-line-strong pb-[0.1rem] hover:border-av-accent hover:text-av-accent-ink"
          >
            The festival
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="/"
            className="border-b-2 border-av-line-strong pb-[0.1rem] hover:border-av-accent hover:text-av-accent-ink"
          >
            MeyAvatar
          </a>
        </p>
      </div>
    </MeyShell>
  );
}
