import { MeyButton, MeyEye, MeyHeroWordmark, MeyLandingHero } from "@meymatrix/ui";
import { FESTIVAL, FESTIVAL_DAY } from "@/lib/festival";

/**
 * Landing hero — the comic cover. The kit's MeyLandingHero owns the fit and
 * the slot rhythm; the app supplies the live eye, the lockup, the event line
 * and the CTA pair.
 */
export default function LandingHero() {
  return (
    <MeyLandingHero
      id="top"
      element="sun"
      offset="8rem"
      className="py-0"
      eye={
        <div className="w-[clamp(104px,17vmin,168px)]">
          <MeyEye element="sun" crop fluid label="MeyAvatar — the sun and the eye" />
        </div>
      }
      title={
        <MeyHeroWordmark
          element="sun"
          className="text-[clamp(2.6rem,7.4vw,5.6rem)]"
        />
      }
      caption={
        <h1 className="m-0 mt-[clamp(0.7rem,2vh,1.5rem)] font-heading text-[clamp(1.4rem,3.5vw,2.85rem)] leading-[1.02] font-bold tracking-[-0.01em] text-balance text-av-ink uppercase">
          A superhero festival
          <br />
          <em className="text-av-accent not-italic">in Bellville.</em>
        </h1>
      }
      subtitle={
        <span className="text-[clamp(0.95rem,1.6vw,1.08rem)] leading-[1.6] text-av-ink-soft">
          Cosplay, card games, comics, food and talks. Saturday 30 January, 10:00 to 18:00, Bellville
          Athletics Stadium.
        </span>
      }
      actions={
        <>
          <MeyButton element="sun" href="/festival#tickets" size="lg" className="min-w-48 max-sm:w-full max-sm:min-w-0">
            Get tickets
          </MeyButton>
          <MeyButton element="sun" href="/festival" size="lg" variant="outline" className="min-w-48 max-sm:w-full max-sm:min-w-0">
            What&rsquo;s on <span aria-hidden="true">→</span>
          </MeyButton>
        </>
      }
      trust={
        <a
          className="inline-flex max-w-full items-center gap-[0.7rem] border-2 border-av-ink bg-white px-[0.85rem] py-2 font-heading text-[0.74rem] font-bold tracking-[0.1em] text-av-ink uppercase shadow-av-sm transition-[translate,box-shadow] duration-120 ease-out hover:translate-[2px_2px] hover:shadow-[1px_1px_0_var(--color-av-ink)]"
          href="/festival"
        >
          <span className="flex-none bg-av-accent px-2 py-[0.16rem] text-av-ink">Next</span>
          <span>
            {FESTIVAL_DAY.day} {FESTIVAL_DAY.month} {FESTIVAL_DAY.year} · {FESTIVAL_DAY.range} ·{" "}
            {FESTIVAL.venue.label}, Bellville
          </span>
          <span aria-hidden="true" className="text-av-accent">
            →
          </span>
        </a>
      }
    />
  );
}
