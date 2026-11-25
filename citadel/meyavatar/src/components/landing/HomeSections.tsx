import { MeyButton, MeyCard, MeyCountdown } from "@meymatrix/ui";
import SectionHead from "@/components/SectionHead";
import { FESTIVAL, FESTIVAL_DAY, PILLARS, festivalDayLabel } from "@/lib/festival";

/* --------------------------------- what it is --------------------------------- */

/** The night band. Mission and vision, then the one line that explains the site. */
export function WhatItIs() {
  return (
    <section className="av-section av-night" aria-labelledby="what-title">
      <div className="av-container">
        <p className="av-kicker">Who we are</p>
        <h2 id="what-title" className="av-h2 max-w-[24ch]">
          Play and have fun with super heroes.
        </h2>
        <p className="m-0 mb-[0.9rem] max-w-[44rem] text-[clamp(1.05rem,1.7vw,1.28rem)] leading-[1.5] text-av-ink-soft">
          That is the mission. The vision goes further:{" "}
          <strong className="text-av-ink">inspire people to become real life super heroes.</strong>
        </p>
        <p className="m-0 max-w-[44rem] text-[0.97rem] leading-[1.6] text-av-ink-faint">
          We run the Superhero Festival on the last Saturday of every month at {FESTIVAL.venue.label}.
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------- what's on ---------------------------------- */

export function WhatsOn() {
  return (
    <section id="whats-on" className="av-section" aria-labelledby="whatson-title">
      <div className="av-container">
        <SectionHead
          kicker="What's on"
          id="whatson-title"
          title={
            <>
              Five <em>things.</em>
            </>
          }
          lede="That is the whole first festival. Everything else comes later."
        />
        <ul className="m-0 grid list-none border-t-[3px] border-av-ink p-0">
          {PILLARS.map((pillar) => (
            <li
              key={pillar.key}
              className="grid grid-cols-[3rem_1fr] gap-[clamp(0.8rem,2vw,1.6rem)] border-b-2 border-av-line py-4"
            >
              <span
                aria-hidden="true"
                className="pt-[0.35rem] font-heading text-[0.8rem] font-bold tracking-[0.14em] text-av-accent-ink"
              >
                {pillar.kicker}
              </span>
              <span>
                <span className="block font-heading text-[clamp(1.05rem,1.8vw,1.3rem)] font-bold tracking-[0.01em] uppercase">
                  {pillar.title}
                </span>
                <span className="mt-[0.15rem] block max-w-[46rem] text-[0.95rem] leading-[1.55] text-av-ink-soft">
                  {pillar.body}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-6 mb-0">
          <a className="av-link" href="/festival#whats-on">
            The full programme <span aria-hidden="true">→</span>
          </a>
        </p>
      </div>
    </section>
  );
}

/* -------------------------------- next festival -------------------------------- */

export function NextFestival() {
  return (
    <section className="av-section av-night" aria-labelledby="next-title">
      <div className="av-container grid grid-cols-[1.25fr_0.75fr] items-center gap-[clamp(1.6rem,4vw,3.4rem)] max-[900px]:grid-cols-1">
        <div>
          <p className="av-kicker">Next festival</p>
          <h2 id="next-title" className="av-h2">
            {FESTIVAL.venue.label}
          </h2>
          <p className="m-0 max-w-[40rem] text-[clamp(0.98rem,1.4vw,1.1rem)] leading-[1.6] text-av-ink-soft">
            {festivalDayLabel()}. {FESTIVAL_DAY.range}, {FESTIVAL_DAY.doors.toLowerCase()}.{" "}
            {FESTIVAL.recurrence} after that.
          </p>
          <div className="mt-6 flex flex-wrap gap-[0.7rem]">
            <MeyButton element="sun" href="/festival#tickets" size="lg">
              Get tickets
            </MeyButton>
            <MeyButton
              element="sun"
              href="/festival/countdown"
              size="lg"
              variant="outline"
              className="border-av-line-strong bg-transparent text-av-ink hover:border-av-ink hover:bg-[rgb(250_248_246/0.12)] hover:text-av-ink"
            >
              Countdown screen <span aria-hidden="true">↗</span>
            </MeyButton>
          </div>
        </div>

        <MeyCard
          element="sun"
          className="av-paper-cutout px-[clamp(1.2rem,3vw,1.8rem)] py-[clamp(1.2rem,3vw,1.8rem)] text-center"
        >
          <p aria-hidden="true" className="m-0 flex items-baseline justify-center gap-[0.45rem] font-heading leading-[0.9] font-bold">
            <span className="text-[clamp(3rem,7vw,4.6rem)] text-av-accent">{FESTIVAL_DAY.day}</span>
            <span className="text-[clamp(1.3rem,2.6vw,1.8rem)] uppercase">{FESTIVAL_DAY.month}</span>
            <span className="text-[0.95rem] text-av-ink-faint">{FESTIVAL_DAY.year}</span>
          </p>
          <p className="mt-[0.55rem] mb-[1.1rem] font-heading text-[0.7rem] font-bold tracking-[0.14em] text-av-ink-faint uppercase">
            {FESTIVAL_DAY.weekday} · {FESTIVAL_DAY.range}
          </p>
          <MeyCountdown
            element="sun"
            target={new Date(FESTIVAL.start)}
            label="the first MeyAvatar Superhero Festival"
            doneLabel="GATES OPEN"
            className="text-[0.9em]"
          />
        </MeyCard>
      </div>
    </section>
  );
}
