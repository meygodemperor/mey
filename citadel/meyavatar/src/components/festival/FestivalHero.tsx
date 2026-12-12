import { MeyButton, MeyCard, MeyCountdown, MeyEye, MeyHeroWordmark, MeyTag } from "@meymatrix/ui";
import FestivalSticker from "@/components/FestivalSticker";
import LocalTime from "./LocalTime";
import { FESTIVAL, FESTIVAL_DAY, festivalDayLabel, monthlyChips } from "@/lib/festival";

/**
 * Festival hero, rebuilt: halftone paper ground, the sun eye over a
 * ray burst, the lockup with its date tag and caption sticker, then
 * the event line, pill CTAs and a countdown plate. Same facts and
 * links as the hero it replaces — `monthlyChips()[0]` is still the
 * next-after-this date, read from the canon in lib/festival.
 */
export default function FestivalHero() {
  const next = monthlyChips()[0];

  return (
    <section id="top" className="flare-halftone relative overflow-hidden">
      <div className="av-container flex flex-col items-center pt-[clamp(2rem,5vw,3.4rem)] pb-[clamp(2.4rem,5vw,3.6rem)] text-center">
        <div className="relative grid place-items-center">
          <div className="relative w-[clamp(170px,26vmin,260px)]">
            <MeyEye element="sun" crop fluid label="MeyAvatar — the sun and the eye" />
          </div>
        </div>

        <MeyHeroWordmark
          element="sun"
          className="mt-[clamp(1rem,3vh,1.8rem)] text-[clamp(3rem,8.4vw,6rem)]"
          tag={`${FESTIVAL_DAY.day} ${FESTIVAL_DAY.month} ${FESTIVAL_DAY.year}`}
          caption={null}
        />
        <h1 className="sr-only">Superhero Festival</h1>

        <FestivalSticker className="-mt-[0.35em] text-[clamp(1rem,3vmin,1.5rem)]" />

        <p className="m-0 mt-[1.2rem] max-w-[44rem] text-[clamp(0.95rem,1.6vw,1.08rem)] leading-[1.6] text-av-ink-soft">
          {FESTIVAL_DAY.range} · {FESTIVAL.venue.label}. Cosplay, games, comics, food and talks, then
          the last Saturday of every month.
        </p>

        <div className="mt-[1.4rem] flex flex-wrap items-center justify-center gap-[0.8rem] max-sm:w-full">
          <MeyButton element="sun" href="#tickets" size="lg" className="min-w-48 max-sm:w-full max-sm:min-w-0">
            Get tickets
          </MeyButton>
          <MeyButton element="sun" href="#grounds" size="lg" variant="outline" className="min-w-48 max-sm:w-full max-sm:min-w-0">
            Where it is <span aria-hidden="true">→</span>
          </MeyButton>
        </div>

        <MeyCard className="mt-[1.8rem] w-full max-w-[42rem] px-[clamp(1.2rem,3vw,1.8rem)] py-[clamp(1.1rem,2.6vw,1.6rem)]">
          <p className="m-0 font-heading text-[clamp(1.05rem,2.2vw,1.4rem)] leading-[1.15] font-bold tracking-[0.04em] uppercase">
            {festivalDayLabel()}
          </p>
          <p className="m-0 mt-[0.4rem] font-heading text-[0.82rem] font-bold tracking-[0.16em] text-av-accent-ink uppercase">
            {FESTIVAL_DAY.doors} · {FESTIVAL_DAY.sast}
          </p>
          <div className="mt-[0.5rem] flex justify-center">
            <LocalTime />
          </div>
          <p className="m-0 mt-[0.4rem] text-[0.8rem] text-av-ink-faint">
            {FESTIVAL.venue.label} · {FESTIVAL.venue.address}
          </p>
          <MeyCountdown
            element="sun"
            target={new Date(FESTIVAL.start)}
            label="the first MeyAvatar Superhero Festival"
            doneLabel="GATES OPEN"
            className="mt-[1rem] border-t-2 border-av-line pt-[0.9rem]"
          />
          {next && (
            <p className="m-0 mt-[0.9rem] flex flex-wrap items-center justify-center gap-2">
              <MeyTag variant="outline">{FESTIVAL.recurrence}</MeyTag>
              <MeyTag>
                Next after this: {next.day} {next.month}
              </MeyTag>
            </p>
          )}
        </MeyCard>
      </div>
    </section>
  );
}
