"use client";

import type { CSSProperties } from "react";
import {
  MeyButton,
  MeyCard,
  MeyEye,
  MeyLandingHero,
  MeyTag,
  MeyWordmark,
} from "@meymatrix/ui";
import { MeyPowerEyebrow, MeyPowerFileHead } from "./MeyPowerChrome";
import {
  CHANGES_ADULTS,
  HERO_CALL,
  HERO_JOURNEY,
  TESTIMONIALS,
  VILLAINS_ADULTS,
  formatRand,
} from "@/lib/content";

const PANEL_PAD = { "--card-pad": "1.5rem" } as CSSProperties;

export function MeyPowerAdultHero() {
  return (
    <MeyLandingHero
      element="lightning"
      id="top"
      offset="4rem"
      className="bg-[radial-gradient(58%_42%_at_50%_30%,color-mix(in_srgb,var(--color-primary)_32%,transparent),transparent_70%)]"
      eye={
        <div className="mx-auto grid aspect-square w-[clamp(150px,28vmin,228px)] place-items-center rounded-full border-[3px] border-ink bg-ink shadow-[8px_8px_0_var(--color-primary)]">
          <div className="w-[46%]">
            <MeyEye element="lightning" crop fluid emblem label="MeyPower bolt and eye" />
          </div>
        </div>
      }
      title={
        <h1 className="text-[clamp(2.9rem,10vw,6.4rem)]">
          <span className="sr-only">
            MeyPower Academy — life coaching for adults 18–45 in Bellville
          </span>
          <MeyWordmark element="lightning" />
        </h1>
      }
      caption={<span className="inline-block -rotate-2 border-2 border-ink bg-primary px-[0.85rem] py-[0.35rem] font-mono text-[0.74rem] font-semibold tracking-[0.16em] text-ink uppercase shadow-[3px_3px_0_#0a0a0a]">Adults 18–45 · Bellville</span>}
      subtitle={
        <>
          You don&apos;t need a new life. You need a direction. Coaching for burnout, purpose,
          confidence and the next step — without the personality-test theatre.
          <span className="mt-[0.85rem] block font-mono text-[0.66rem] tracking-[0.12em] uppercase text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:decoration-primary [&_a]:decoration-2 [&_a]:underline-offset-[0.25em]">
            Looking for the kids&apos; track? <a href="/#young-heroes">Start here.</a>
          </span>
        </>
      }
      actions={
        <>
          <MeyButton element="lightning" href="/book" size="lg">
            Book a Hero&apos;s Call — R350
          </MeyButton>
          <MeyButton element="lightning" href="#journey" variant="outline" size="lg">
            See the Hero&apos;s Journey
          </MeyButton>
        </>
      }
      trust={
        <ul className="mpp-trust">
          {["Adults 18–45", "1:1 coaching", "Bellville or online", "Four slots a week"].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      }
    />
  );
}

export function MeyPowerAdultVillains() {
  return (
    <section id="villains" className="mpp-section">
      <MeyPowerFileHead
        tab="The villains"
        title="The flat days have a pattern."
        lede="Not a diagnosis. Not a personality flaw. A set of stories that make it hard to hear what you actually want."
      />
      <div className="grid gap-4 md:grid-cols-[repeat(2,minmax(0,1fr))]">
        {VILLAINS_ADULTS.map((villain, i) => (
          <MeyCard key={villain.name} element="lightning" className="mpp-villain">
            <MeyTag element="lightning" variant="outline">
              Villain {String(i + 1).padStart(2, "0")}
            </MeyTag>
            <h3>{villain.name}</h3>
            <p>{villain.text}</p>
          </MeyCard>
        ))}
      </div>
    </section>
  );
}

export function MeyPowerAdultJourney() {
  return (
    <section id="journey" className="mpp-section">
      <MeyPowerFileHead
        tab="Pricing"
        title="The Hero's Journey."
        lede="Four sessions, one direction, a plan you can run. The Hero's Call is the first step and the fee comes off the package."
      />

      <MeyCard element="lightning" className="mpp-offer mpp-offer-adults" style={PANEL_PAD}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <MeyPowerEyebrow>{HERO_JOURNEY.eyebrow}</MeyPowerEyebrow>
            <h3>{HERO_JOURNEY.name}</h3>
          </div>
          <div className="flex-none text-right font-heading text-[clamp(1.55rem,4vw,2.1rem)] font-extrabold leading-[0.95] tracking-[-0.04em] [&_small]:mt-[0.3rem] [&_small]:block [&_small]:font-mono [&_small]:text-[0.6rem] [&_small]:font-medium [&_small]:tracking-[0.08em] [&_small]:uppercase [&_small]:text-muted-foreground">
            {formatRand(HERO_JOURNEY.price)}
            <small>Deposit {formatRand(HERO_JOURNEY.deposit)}</small>
          </div>
        </div>

        <p className="text-[0.88rem] leading-[1.6]">{HERO_JOURNEY.summary}</p>
        <p className="font-mono text-[0.62rem] tracking-[0.1em] uppercase text-muted-foreground">{HERO_JOURNEY.format}</p>

        <div className="grid gap-4 border-t-[1.5px] border-dashed border-[color-mix(in_srgb,var(--color-foreground)_22%,transparent)] pt-[0.9rem] sm:grid-cols-2">
          <div>
            <p className="mpp-eyebrow">What&apos;s included</p>
            <ul className="mpp-offer__includes">
              {HERO_JOURNEY.includes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mpp-eyebrow">What you leave with</p>
            <ul className="mpp-offer__includes">
              {HERO_JOURNEY.outcomes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-auto flex flex-wrap gap-[0.6rem] pt-[0.9rem]">
          <MeyButton element="lightning" href="/book" size="lg">
            Start with a Hero&apos;s Call
          </MeyButton>
          <MeyButton element="lightning" href="#how" variant="outline" size="lg">
            See the method
          </MeyButton>
        </div>
      </MeyCard>

      <p className="mpp-section-note">
        The Hero&apos;s Call is {formatRand(HERO_CALL.price)} for 30 minutes online. It is credited
        toward a package booked within 7 days. A 50% deposit holds the place.
      </p>
    </section>
  );
}

export function MeyPowerAdultChanges() {
  return (
    <section id="evidence" className="mpp-section">
      <MeyPowerFileHead
        tab="The evidence"
        title="What changes."
        lede="No borrowed quotes and no personality-test results. The proof is the pattern you can name and the experiment you actually run."
      />

      <div className="grid gap-4 md:grid-cols-[repeat(3,minmax(0,1fr))]">
        {CHANGES_ADULTS.map((change, i) => (
          <MeyCard key={change.title} element="lightning" className="mpp-note-card">
            <span className="inline-flex size-[2.4rem] items-center justify-center rounded-[0.6rem] border-2 border-ink bg-primary font-mono text-[0.68rem] font-semibold text-ink">{String(i + 1).padStart(2, "0")}</span>
            <h3>{change.title}</h3>
            <p>{change.text}</p>
          </MeyCard>
        ))}
      </div>

      <MeyCard element="lightning" className="mt-4" style={PANEL_PAD}>
        <MeyPowerEyebrow>The direction map</MeyPowerEyebrow>
        <p className="mt-[0.4rem] text-[0.88rem] leading-[1.55] text-muted-foreground">
          One page. Four questions. A working hypothesis you can test for 30 days.
        </p>
        <div className="mt-4 grid grid-cols-[repeat(2,minmax(0,1fr))] overflow-hidden rounded-[0.8rem] border-2 border-foreground bg-card">
          {[
            ["What gives me energy", "The work that leaves me more awake."],
            ["What drains me", "The pattern I keep calling discipline."],
            ["The story underneath", "The thing I have been avoiding."],
            ["The next experiment", "One move I can run this week."],
          ].map(([label, text]) => (
            <div key={label} className="border-r-[1.5px] border-b-[1.5px] border-dashed border-[color-mix(in_srgb,var(--color-foreground)_24%,transparent)] p-[0.9rem] [&:nth-child(2n)]:border-r-0 [&:nth-child(n+3)]:border-b-0">
              <p className="font-mono text-[0.6rem] font-semibold tracking-[0.12em] uppercase text-muted-foreground">{label}</p>
              <p className="mt-[0.35rem] font-heading text-[0.92rem] font-bold leading-[1.2] tracking-[-0.01em]">{text}</p>
            </div>
          ))}
        </div>
      </MeyCard>
    </section>
  );
}

export function MeyPowerAdultQuote() {
  const adultStory = TESTIMONIALS.find((testimonial) => testimonial.track === "adults");

  return (
    <section className="mpp-section">
      <MeyCard element="lightning" className="border-primary bg-foreground text-background [&_blockquote]:font-heading [&_blockquote]:text-[clamp(2rem,5.5vw,4.2rem)] [&_blockquote]:font-extrabold [&_blockquote]:leading-[0.92] [&_blockquote]:tracking-[-0.05em] [&_blockquote]:text-balance [&_p]:mt-4 [&_p]:font-mono [&_p]:text-[0.64rem] [&_p]:tracking-[0.12em] [&_p]:uppercase [&_p]:text-[rgb(255_255_255/0.55)]" style={PANEL_PAD}>
        <blockquote>The opposite of burnout isn&apos;t rest. It&apos;s direction.</blockquote>
        <p>The working idea behind the Hero&apos;s Journey.</p>
      </MeyCard>

      {adultStory ? (
        <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
          <MeyCard element="lightning" className="mpp-quote">
            <MeyTag element="lightning" variant="outline">
              Sample story
            </MeyTag>
            <blockquote>&ldquo;{adultStory.quote}&rdquo;</blockquote>
            <p className="mt-auto border-t-[1.5px] border-dashed border-[color-mix(in_srgb,var(--color-foreground)_22%,transparent)] pt-[0.6rem] font-mono text-[0.6rem] tracking-[0.1em] uppercase text-muted-foreground">{adultStory.attribution}</p>
          </MeyCard>
        </div>
      ) : null}
    </section>
  );
}

export function MeyPowerAdultKidsDoor() {
  return (
    <section className="mpp-section">
      <MeyPowerFileHead
        tab="Young Heroes"
        title="Looking for coaching for your child?"
        lede="The kids' track is the front door of MeyPower Academy. Ages 7–14, one-to-one, parent-first."
      />
      <MeyCard element="lightning" className="mpp-door-kids" style={PANEL_PAD}>
        <MeyPowerEyebrow>For parents · Kids 7–14</MeyPowerEyebrow>
        <h3>Every kid has a superpower. Some just need a room to find it.</h3>
        <p className="mpp-door__text">
          The Origin Story is a four-session coaching adventure with a parent intake, a parent
          debrief and a Hero Map. You are in the loop the whole way.
        </p>
        <div className="mpp-door__actions">
          <MeyButton element="lightning" href="/#young-heroes" size="lg">
            Meet the young heroes
          </MeyButton>
          <MeyButton element="lightning" href="/book" variant="outline" size="lg">
            Book a Hero&apos;s Call
          </MeyButton>
        </div>
      </MeyCard>
    </section>
  );
}
