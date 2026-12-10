import { MeyButton, MeyCard, MeyQR } from "@meymatrix/ui";
import SectionHead from "@/components/SectionHead";
import {
  COSPLAY_COMPS,
  FAQ,
  FESTIVAL,
  FESTIVAL_DAY,
  IN_THE_WORKS,
  PILLARS,
  PRACTICAL,
  TABLETOP,
  TIMETABLE,
} from "@/lib/festival";
import { SITE } from "@/lib/site";

const mailto = (subject: string) =>
  `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}`;

const TAG_STYLES: Record<string, string> = {
  cosplay: "border-av-accent bg-av-accent text-av-ink",
  talk: "border-av-ink bg-av-ink text-av-paper",
  game: "border-av-ink bg-av-accent-2 text-white",
  ceremony: "border-av-ink bg-transparent text-av-ink-soft",
};

/* -------------------------------- what's on -------------------------------- */

export function WhatsOn() {
  return (
    <section id="whats-on" className="av-section" aria-labelledby="whats-on-title">
      <div className="av-container">
        <SectionHead
          kicker="What's on"
          id="whats-on-title"
          title={
            <>
              Five <em>things.</em>
            </>
          }
          lede="The whole first festival. Everything else is on the poster for later."
        />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-[clamp(1rem,2.4vw,1.5rem)] [&_.av-list]:mt-auto [&_.av-list]:pt-[0.6rem]">
          {PILLARS.map((pillar, index) => (
            <MeyCard
              key={pillar.key}
              element="sun"
              className={["flex flex-col", index === 0 && "min-[1000px]:col-span-2"]
                .filter(Boolean)
                .join(" ")}
            >
              <p className="av-kicker-tight">{pillar.kicker}</p>
              <h3 className="av-h3">{pillar.title}</h3>
              <p className="av-body text-[0.95rem] text-av-ink">{pillar.body}</p>
              <ul className="av-list">
                {pillar.detail.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </MeyCard>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- cosplay -------------------------------- */

export function CosplayComps() {
  return (
    <section
      id="cosplay"
      className="av-section av-night border-y-[3px] border-av-ink"
      aria-labelledby="cosplay-title"
    >
      <div className="av-container">
        <SectionHead
          kicker="Cosplay"
          id="cosplay-title"
          title={
            <>
              Two <em>competitions.</em>
            </>
          }
          lede="One for the build, one for the bit. Both on the main stage."
        />

        <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-[clamp(1.2rem,3vw,2rem)]">
          {COSPLAY_COMPS.map((comp) => (
            <article
              key={comp.key}
              className="av-paper-cutout flex flex-col gap-[0.9rem] border-2 border-av-ink bg-white p-[clamp(1.2rem,2.8vw,1.9rem)] shadow-[6px_6px_0_rgb(0_0_0/0.45)]"
            >
              <div className="border-b-2 border-av-ink pb-[0.8rem]">
                <p className="av-kicker-tight">{comp.tagline}</p>
                <h3 className="m-0 font-heading text-[clamp(1.5rem,3vw,2rem)] leading-[0.98] font-bold tracking-[-0.01em] text-balance text-av-ink uppercase">
                  {comp.name}
                </h3>
              </div>
              <p className="av-body">{comp.body}</p>

              <ul className="m-0 grid list-none gap-[0.55rem] p-0">
                {comp.criteria.map((criterion) => (
                  <li key={criterion.label} className="grid grid-cols-[1fr_5rem_2rem] items-center gap-[0.7rem] text-[0.82rem]">
                    <span className="font-heading text-[0.72rem] font-bold tracking-[0.06em] text-av-ink-soft uppercase">
                      {criterion.label}
                    </span>
                    <span aria-hidden="true" className="block h-[0.6rem] border-2 border-av-ink bg-av-paper-2">
                      <span className="block h-full bg-av-accent" style={{ width: `${criterion.weight}%` }} />
                    </span>
                    <span className="text-right font-heading text-[0.78rem] font-bold text-av-accent-ink">
                      {criterion.weight}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="m-0 text-[0.78rem] text-av-ink-faint">{comp.registerBy}</p>
              <MeyButton
                element="sun"
                variant="outline"
                href={mailto(`Cosplay — ${comp.name}`)}
                className="self-start"
              >
                Register interest
              </MeyButton>
            </article>
          ))}
        </div>

        <p className="av-fineprint">
          Prizes announced closer to the day: cash, MeyGateway credit and a prop build from
          MeyFoundry.
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------- games ---------------------------------- */

export function Games() {
  return (
    <section id="games" className="av-section" aria-labelledby="games-title">
      <div className="av-container grid grid-cols-[1fr_1fr] items-start gap-[clamp(1.4rem,4vw,3rem)] max-[900px]:grid-cols-1">
        <div>
          <SectionHead
            kicker="Games room"
            id="games-title"
            title={
              <>
                Cards from 11:00. <em>Boards all day.</em>
              </>
            }
            lede={TABLETOP.body}
          />
          <p className="av-fineprint">{TABLETOP.entry}</p>
        </div>
        <ul className="m-0 grid list-none gap-[0.6rem] p-0">
          {TABLETOP.formats.map((format, index) => (
            <li
              key={format.name}
              className="flex gap-[0.9rem] border-2 border-av-ink bg-white px-4 py-[0.9rem] shadow-av-sm"
            >
              <span aria-hidden="true" className="font-heading text-[1.1rem] leading-[1.2] font-bold text-av-accent-ink">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>
                <strong className="block font-heading text-[0.9rem] tracking-[0.04em] uppercase">
                  {format.name}
                </strong>
                <span className="mt-[0.15rem] block text-[0.8rem] text-av-ink-faint">
                  {format.detail}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* --------------------------------- stage --------------------------------- */

export function Stage() {
  return (
    <section id="stage" className="av-section" aria-labelledby="stage-title">
      <div className="av-container">
        <SectionHead
          kicker="Stage"
          id="stage-title"
          title={
            <>
              Five talks, <em>one guest.</em>
            </>
          }
          lede="Seating is first come. Times may shift by a few minutes on the day."
        />

        <ol className="m-0 grid list-none border-t-2 border-av-ink p-0">
          {TIMETABLE.map((slot) => (
            <li
              key={`${slot.time}-${slot.title}`}
              className="grid grid-cols-[4.2rem_1fr_9rem_auto] items-center gap-[0.9rem] border-b border-av-line px-[0.2rem] py-[0.8rem] max-[900px]:grid-cols-[3.4rem_1fr_auto] max-[900px]:items-start"
            >
              <span className="font-heading text-[1.05rem] font-bold tracking-[0.04em] text-av-accent-ink">
                {slot.time}
              </span>
              <span className="min-w-0">
                <span className="block font-heading text-[0.98rem] font-bold tracking-[0.02em] uppercase">
                  {slot.title}
                </span>
                {slot.note && (
                  <span className="mt-[0.1rem] block text-[0.78rem] text-av-ink-faint">
                    {slot.note}
                  </span>
                )}
              </span>
              <span className="text-[0.76rem] text-av-ink-soft max-[900px]:hidden">
                {slot.where}
              </span>
              {slot.tag && (
                <span
                  className={`justify-self-end border-2 px-[0.45rem] py-[0.14rem] font-heading text-[0.62rem] font-bold tracking-[0.14em] uppercase ${TAG_STYLES[slot.tag]}`}
                >
                  {slot.tag}
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------ coming later ------------------------------ */

export function ComingLater() {
  return (
    <section id="later" className="av-section" aria-labelledby="later-title">
      <div className="av-container">
        <SectionHead
          kicker="Coming later"
          id="later-title"
          title={
            <>
              Not in <em>January.</em>
            </>
          }
          lede="Four things we are building. Each one gets its own announcement when it is ready."
        />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[clamp(1rem,2.4vw,1.5rem)]">
          {IN_THE_WORKS.map((item) => (
            <article key={item.name} className="border-t-[3px] border-av-ink pt-[0.9rem]">
              <p className="mt-0 mr-0 mb-[0.6rem] ml-0 inline-block border-2 border-dashed border-av-line-strong px-[0.45rem] py-[0.14rem] font-heading text-[0.62rem] font-bold tracking-[0.16em] text-av-ink-faint uppercase">
                {item.status}
              </p>
              <h3 className="av-h3">{item.name}</h3>
              <p className="av-body">{item.detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- tickets --------------------------------- */

export function Tickets() {
  const { pass } = FESTIVAL;
  return (
    <section
      id="tickets"
      className="av-section border-y-[3px] border-av-ink bg-av-accent text-av-ink [&_.av-h2_em]:text-av-ink [&_.av-lede]:text-av-ink [&_.av-list>li]:text-av-ink [&_.av-list>li::before]:text-av-ink"
      aria-labelledby="tickets-title"
    >
      <div className="av-container grid grid-cols-[1.15fr_0.85fr] items-center gap-[clamp(1.6rem,4vw,3rem)] max-[900px]:grid-cols-1">
        <div>
          <p className="av-kicker">Tickets</p>
          <h2 id="tickets-title" className="av-h2">
            One day. <em>One pass.</em>
          </h2>
          <p className="av-lede">
            The ticket covers the whole day and starts you in the game with 500 MeyAgency credits.
          </p>
          <ul className="av-check-list">
            <li>{pass.includes}</li>
            <li>{pass.kids} with a paying adult</li>
            <li>All talks, the games room and both cosplay rounds</li>
            <li>Re-entry all day with your wristband</li>
          </ul>
        </div>

        <div className="border-[3px] border-av-ink bg-white p-[clamp(1.2rem,2.6vw,1.8rem)] text-av-ink shadow-[8px_8px_0_var(--mey-text)]">
          <p className="mt-0 mb-[0.6rem] font-heading text-[0.66rem] font-bold tracking-[0.2em] text-av-ink-faint uppercase">
            {FESTIVAL.short}
          </p>
          <p className="m-0 mb-[0.8rem] flex items-baseline justify-between gap-4 border-b-2 border-av-ink pb-[0.6rem]">
            <span className="font-heading text-[0.8rem] font-bold tracking-[0.16em] uppercase">
              Price
            </span>
            <span className="font-heading text-[clamp(2rem,4vw,2.8rem)] leading-none font-bold text-av-accent">
              TBA
            </span>
          </p>
          <p className="mt-0 mb-[0.25rem] text-[0.84rem] text-av-ink-soft">
            {FESTIVAL_DAY.day} {FESTIVAL_DAY.month} {FESTIVAL_DAY.year} · {FESTIVAL_DAY.range}
          </p>
          <p className="mt-0 mb-[0.25rem] text-[0.84rem] text-av-ink-soft">{FESTIVAL.venue.label}</p>
          <MeyButton
            element="sun"
            size="lg"
            href={mailto("Festival tickets — register interest")}
            className="mt-4 w-full"
          >
            Register interest
          </MeyButton>
          <p className="mt-[0.9rem] mb-0 text-[0.72rem] leading-[1.5] text-av-ink-faint">
            Price and platform go live together. Registering gets you that mail first, and a cosplay
            slot if you want one.
          </p>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------- practical -------------------------------- */

export function Practical() {
  return (
    <section id="before" className="av-section" aria-labelledby="before-title">
      <div className="av-container">
        <SectionHead
          kicker="Before you come"
          id="before-title"
          title={
            <>
              Four things <em>to know.</em>
            </>
          }
        />
        <div className="grid grid-cols-[repeat(auto-fit,minmax(215px,1fr))] gap-[clamp(1rem,2.4vw,1.6rem)] [&_.av-list>li]:text-[0.84rem]">
          {PRACTICAL.map((block) => (
            <div key={block.title}>
              <h3 className="av-h3">{block.title}</h3>
              <ul className="av-list">
                {block.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------- faq ----------------------------------- */

export function Faq() {
  return (
    <section id="questions" className="av-section" aria-labelledby="questions-title">
      <div className="av-container grid grid-cols-1 items-start gap-[clamp(1.4rem,4vw,3rem)] min-[900px]:grid-cols-[0.8fr_1.2fr]">
        <SectionHead
          kicker="Questions"
          id="questions-title"
          title={
            <>
              Short <em>answers.</em>
            </>
          }
        />
        <div className="border-t-2 border-av-ink">
          {FAQ.map((item) => (
            <details key={item.q} className="group border-b border-av-line">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-[0.1rem] py-[0.9rem] font-heading text-[0.95rem] font-bold tracking-[0.02em] uppercase [&::-webkit-details-marker]:hidden">
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className="grid size-6 flex-none place-items-center border-2 border-av-ink text-[0.95rem] leading-none transition-colors duration-120 group-open:border-av-accent group-open:bg-av-accent group-open:text-av-ink"
                >
                  +
                </span>
              </summary>
              <p className="m-0 mb-4 max-w-[52ch] text-[0.9rem] leading-[1.6] text-av-ink-soft">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- closing --------------------------------- */

export function Closing() {
  return (
    <section
      className="av-section av-night border-y-[3px] border-av-ink"
      aria-labelledby="closing-title"
    >
      <div className="av-container grid grid-cols-[1.3fr_0.7fr] items-center gap-[clamp(1.6rem,4vw,3rem)] max-[900px]:grid-cols-1">
        <div>
          <p className="av-kicker">Vision</p>
          <h2 id="closing-title" className="av-h2">
            Inspire people to become <em>real life super heroes.</em>
          </h2>
          <p className="av-lede">
            {FESTIVAL.venue.label}, {FESTIVAL.venue.address}. {FESTIVAL_DAY.doors}, out at 18:00.
            Then the last Saturday of every month.
          </p>
          <div className="mt-[1.6rem] flex flex-wrap gap-[0.7rem]">
            <MeyButton element="sun" href={mailto("Festival tickets — register interest")} size="lg">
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
        <figure className="av-paper-cutout m-0 grid justify-items-center justify-self-end gap-[0.6rem] border-2 border-av-ink bg-white p-4 shadow-[6px_6px_0_rgb(0_0_0/0.45)] max-[900px]:justify-self-start">
          <MeyQR url={FESTIVAL.url} element="sun" size={176} label="Scan for the festival page" />
          <figcaption className="max-w-48 text-center text-[0.72rem] leading-[1.4] text-av-ink-faint">
            Scan it. Send it to the one who always drives.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
