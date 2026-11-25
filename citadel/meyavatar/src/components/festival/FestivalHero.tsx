import { MeyButton, MeyCountdown, MeyEye, MeyHeroWordmark, MeyLandingHero } from "@meymatrix/ui";
import LocalTime from "./LocalTime";
import { FESTIVAL, FESTIVAL_DAY, festivalDayLabel, monthlyChips } from "@/lib/festival";

/**
 * Festival hero. Same shape as the landing cover: the live eye, the lockup,
 * then the plain event line. `fit={false}` because this page is a scrolling
 * document, not a one-screen cover.
 */
export default function FestivalHero() {
  const next = monthlyChips()[0];

  return (
    <MeyLandingHero
      id="top"
      element="sun"
      fit={false}
      offset="4.75rem"
      className="px-0 pt-[clamp(2rem,5vw,3.4rem)] pb-[clamp(1.2rem,3vw,2rem)]"
      eye={<MeyEye element="sun" crop fluid label="MeyAvatar — the sun and the eye" />}
      title={
        <MeyHeroWordmark
          element="sun"
          className="mt-[clamp(1.2rem,3vh,2.2rem)] mb-[clamp(1.2rem,3vh,2.2rem)] text-[clamp(3.4rem,8.4vw,6rem)]"
          tag={`${FESTIVAL_DAY.day} ${FESTIVAL_DAY.month} ${FESTIVAL_DAY.year}`}
            caption={<span aria-hidden="true">Superhero Festival</span>}
          />
        }
      caption={<h1 className="sr-only">Superhero Festival</h1>}
      subtitle={
        <span className="text-[clamp(0.95rem,1.6vw,1.08rem)] leading-[1.6] text-av-ink-soft">
          {FESTIVAL_DAY.range} · {FESTIVAL.venue.label}. Cosplay, games, comics, food and talks, then
          the last Saturday of every month.
        </span>
      }
      actions={
        <>
          <MeyButton element="sun" href="#tickets" size="lg">
            Get tickets
          </MeyButton>
          <MeyButton element="sun" href="#grounds" size="lg" variant="outline">
            Where it is <span aria-hidden="true">→</span>
          </MeyButton>
        </>
      }
      trust={
        <div className="grid w-full justify-items-center gap-[1.2rem]">
          <div className="grid justify-items-center gap-[0.15rem] text-center">
            <p className="m-0 font-heading text-[clamp(1rem,2vw,1.3rem)] font-bold tracking-[0.06em] uppercase">
              {festivalDayLabel()}
            </p>
            <p className="m-0 font-heading text-[0.82rem] font-bold tracking-[0.16em] text-av-accent-ink uppercase">
              {FESTIVAL_DAY.doors} · {FESTIVAL_DAY.sast}
            </p>
            <LocalTime />
            <p className="m-0 text-[0.76rem] text-av-ink-faint">
              {FESTIVAL.venue.label} · {FESTIVAL.venue.address}
            </p>
          </div>
          <MeyCountdown
            element="sun"
            target={new Date(FESTIVAL.start)}
            label="the first MeyAvatar Superhero Festival"
            doneLabel="GATES OPEN"
            className="border-2 border-av-ink bg-white px-[1.2rem] py-[0.9rem] shadow-av-sm"
          />
          {next && (
            <p className="m-0 font-heading text-[0.7rem] font-bold tracking-[0.14em] text-av-ink-faint uppercase">
              {FESTIVAL.recurrence}. Next after this: {next.day} {next.month}.
            </p>
          )}
        </div>
      }
    />
  );
}
