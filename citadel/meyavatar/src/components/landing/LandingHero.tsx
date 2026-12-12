import { MeyButton, MeyEye, MeyHeroWordmark } from "@meymatrix/ui";
import { FESTIVAL, FESTIVAL_DAY } from "@/lib/festival";

/**
 * Landing hero — the comic cover, rebuilt: halftone dot field on
 * paper, the live sun eye over a ray burst, the lockup, an impact
 * headline, pill CTAs and the next-festival date plate. Same words
 * and links as the cover it replaces; the stage is the flare pack's.
 */
export default function LandingHero() {
  return (
    <section id="top" className="flare-halftone relative overflow-hidden">
      <div className="av-container flex flex-col items-center pt-[clamp(2.2rem,6vw,4rem)] pb-[clamp(2.6rem,6vw,4.5rem)] text-center">
        <div className="relative grid place-items-center">
          <div className="relative w-[clamp(150px,24vmin,240px)]">
            <MeyEye element="sun" crop fluid label="MeyAvatar — the sun and the eye" />
          </div>
        </div>

        <MeyHeroWordmark element="sun" className="mt-[clamp(1rem,3vh,1.8rem)] text-[clamp(2.8rem,8vw,6rem)]" />

        <h1 className="av-h1 mt-[clamp(1.2rem,3vh,2rem)] mb-[1.1rem] text-[clamp(2rem,5.2vw,3.8rem)]">
          A superhero festival
          <br />
          <span className="flare-impact">in Bellville.</span>
        </h1>

        <p className="av-lede mb-[1.6rem]">
          Cosplay, card games, comics, food and talks. Saturday 30 January, 10:00 to 18:00, Bellville
          Athletics Stadium.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-[0.8rem] max-sm:w-full">
          <MeyButton element="sun" href="/festival#tickets" size="lg" className="min-w-48 max-sm:w-full max-sm:min-w-0">
            Get tickets
          </MeyButton>
          <MeyButton element="sun" href="/festival" size="lg" variant="outline" className="min-w-48 max-sm:w-full max-sm:min-w-0">
            What&rsquo;s on <span aria-hidden="true">→</span>
          </MeyButton>
        </div>

        <a
          className="mt-[1.6rem] inline-flex max-w-full items-center gap-[0.9rem] border-2 border-av-ink bg-[var(--mey-surface)] px-[0.9rem] py-2 font-heading text-[0.74rem] font-bold tracking-[0.1em] text-av-ink uppercase shadow-av-sm transition-[translate,box-shadow] duration-120 ease-out hover:translate-[2px_2px] hover:shadow-[1px_1px_0_var(--color-av-ink)]"
          href="/festival"
        >
          <span aria-hidden="true" className="av-burst grid size-11 flex-none place-items-center bg-av-accent text-[0.62rem] leading-none text-av-ink">
            <span>
              {FESTIVAL_DAY.day}
              <br />
              {FESTIVAL_DAY.month}
            </span>
          </span>
          <span className="text-left">
            Next — {FESTIVAL_DAY.day} {FESTIVAL_DAY.month} {FESTIVAL_DAY.year} · {FESTIVAL_DAY.range} ·{" "}
            {FESTIVAL.venue.label}, Bellville
          </span>
          <span aria-hidden="true" className="text-av-accent-ink">
            →
          </span>
        </a>
      </div>
    </section>
  );
}
