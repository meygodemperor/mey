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
  CHANGES_KIDS,
  CONTACT,
  FOUNDER,
  HERO_CALL,
  HERO_JOURNEY,
  ORIGIN_STORY,
  PROCESS_KIDS,
  TESTIMONIALS,
  VILLAINS_KIDS,
  formatRand,
  type Offer,
  type Testimonial,
} from "@/lib/content";

/* --------------------------------------------------------------- helpers */

const CARD_BLEED = { "--card-pad": "0" } as CSSProperties;
const PANEL_PAD = { "--card-pad": "1.5rem" } as CSSProperties;

/* ------------------------------------------------------------------ hero */

export function MeyPowerHero() {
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
            MeyPower Academy — superhero life coaching for kids 7–14 in Bellville
          </span>
          <MeyWordmark element="lightning" />
        </h1>
      }
      caption={<span className="inline-block -rotate-2 border-2 border-ink bg-primary px-[0.85rem] py-[0.35rem] font-mono text-[0.74rem] font-semibold tracking-[0.16em] text-ink uppercase shadow-[3px_3px_0_#0a0a0a]">Kids 7–14 · Bellville</span>}
      subtitle={
        <>
          Every kid has a superpower. Some just need a room to find it. One-to-one coaching that
          helps your child name what lights them up, train it, and use it in real life.
          <span className="mt-[0.85rem] block font-mono text-[0.66rem] tracking-[0.12em] uppercase text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:decoration-primary [&_a]:decoration-2 [&_a]:underline-offset-[0.25em]">
            Adults 18–45? <a href="/adults">Your track is here.</a>
          </span>
        </>
      }
      actions={
        <>
          <MeyButton element="lightning" href="/book" size="lg">
            Book a Hero&apos;s Call — R350
          </MeyButton>
          <MeyButton element="lightning" href="#pricing" variant="outline" size="lg">
            See the Origin Story
          </MeyButton>
        </>
      }
      trust={
        <ul className="mpp-trust">
          {["Ages 7–14", "1:1 coaching", "Parent intake + debrief", "Four slots a week"].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      }
    />
  );
}

/* ----------------------------------------------------------------- doors */

export function MeyPowerDoors() {
  return (
    <section className="mpp-section">
      <MeyPowerFileHead
        tab="Start here"
        title="Two doors. One practice."
        lede="Kids first. Grown-ups, you are not an afterthought — the adult track is live at the same time."
      />

      <div className="grid gap-4 min-[900px]:grid-cols-[1.15fr_0.85fr] min-[900px]:items-stretch">
        <MeyCard element="lightning" className="mpp-door-kids" style={PANEL_PAD}>
          <MeyPowerEyebrow>For parents · Kids 7–14</MeyPowerEyebrow>
          <h3>Your kid&apos;s superpower is in there.</h3>
          <p className="mpp-door__text">
            A four-session coaching adventure for the kid who is curious, quiet, busy, worried, or
            all of the above. We start with what lights them up, not what is wrong with them.
          </p>
          <ul className="mpp-door__list">
            <li>Parent intake and debrief</li>
            <li>Four one-to-one sessions</li>
            <li>A Hero Map they can keep</li>
          </ul>
          <div className="mpp-door__actions">
            <MeyButton element="lightning" href="#young-heroes" size="lg">
              Meet the young heroes
            </MeyButton>
            <MeyButton element="lightning" href="/book" variant="outline" size="lg">
              Book a Hero&apos;s Call
            </MeyButton>
          </div>
        </MeyCard>

        <MeyCard element="lightning" className="mpp-door-adults" style={PANEL_PAD}>
          <MeyPowerEyebrow>For grown-ups · Adults 18–45</MeyPowerEyebrow>
          <h3>You don&apos;t need a new life. You need a direction.</h3>
          <p className="mpp-door__text">
            Four sessions for the adult who is good at getting things done and not sure why it all
            feels flat. Burnout, purpose, confidence, and the next step.
          </p>
          <ul className="mpp-door__list">
            <li>One-to-one, in Bellville or online</li>
            <li>A 30-day plan you can run</li>
            <li>No personality-test theatre</li>
          </ul>
          <div className="mpp-door__actions">
            <MeyButton element="lightning" href="/adults" size="lg">
              See the Hero&apos;s Journey
            </MeyButton>
            <MeyButton element="lightning" href="/book" variant="outline" size="lg">
              Book a Hero&apos;s Call
            </MeyButton>
          </div>
        </MeyCard>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- villains */

export function MeyPowerVillains() {
  return (
    <section id="young-heroes" className="mpp-section">
      <MeyPowerFileHead
        tab="Young Heroes"
        title="The villains are real. So is the power."
        lede="These are not diagnoses. They are the stories that get in the way of a kid noticing what they are actually good at."
      />

      <div className="grid gap-4 md:grid-cols-[repeat(2,minmax(0,1fr))]">
        {VILLAINS_KIDS.map((villain, i) => (
          <MeyCard key={villain.name} element="lightning" className="mpp-villain">
            <MeyTag element="lightning" variant="outline">
              Villain {String(i + 1).padStart(2, "0")}
            </MeyTag>
            <h3>{villain.name}</h3>
            <p>{villain.text}</p>
          </MeyCard>
        ))}
      </div>

      <p className="mpp-section-note">
        The Hero&apos;s Code is how we turn the volume down: <strong>Find → Train → Use → Show.</strong>
      </p>
    </section>
  );
}

/* ---------------------------------------------------------------- pricing */

function OfferCard({ offer }: { offer: Offer }) {
  const adult = offer.track === "adults";

  return (
    <MeyCard
      element="lightning"
      className={offer.track === "adults" ? "mpp-offer mpp-offer-adults" : "mpp-offer mpp-offer-kids"}
      style={PANEL_PAD}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <MeyPowerEyebrow>{offer.eyebrow}</MeyPowerEyebrow>
          <h3>{offer.name}</h3>
        </div>
        <div className="flex-none text-right font-heading text-[clamp(1.55rem,4vw,2.1rem)] font-extrabold leading-[0.95] tracking-[-0.04em] [&_small]:mt-[0.3rem] [&_small]:block [&_small]:font-mono [&_small]:text-[0.6rem] [&_small]:font-medium [&_small]:tracking-[0.08em] [&_small]:uppercase [&_small]:text-muted-foreground">
          {formatRand(offer.price)}
          <small>Deposit {formatRand(offer.deposit)}</small>
        </div>
      </div>

      <p className="text-[0.88rem] leading-[1.6]">{offer.summary}</p>
      <p className="font-mono text-[0.62rem] tracking-[0.1em] uppercase text-muted-foreground">{offer.format}</p>

      <ul className="mpp-offer__includes">
        {offer.includes.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <div className="mt-auto flex flex-wrap gap-[0.6rem] pt-[0.9rem]">
        <MeyButton element="lightning" href="/book" size="lg">
          Start with a Hero&apos;s Call
        </MeyButton>
        {adult ? (
          <MeyButton element="lightning" href="/adults" variant="outline" size="lg">
            Read the adult track
          </MeyButton>
        ) : (
          <MeyButton element="lightning" href="#how" variant="outline" size="lg">
            See how it works
          </MeyButton>
        )}
      </div>
    </MeyCard>
  );
}

export function MeyPowerOffers() {
  return (
    <section id="pricing" className="mpp-section">
      <MeyPowerFileHead
        tab="Pricing"
        title="One paid call. Two ways to train."
        lede="The Hero's Call is the only entry point. It is a real conversation, not a free sales pitch. If we are a fit, the fee comes off your package."
      />

      <MeyCard element="lightning" className="mpp-hero-call" style={PANEL_PAD}>
        <div>
          <MeyPowerEyebrow>Start here · 30 minutes online</MeyPowerEyebrow>
          <h3 className="mt-[0.35rem] font-heading text-[clamp(2rem,5vw,3rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">The Hero&apos;s Call</h3>
          <p className="max-w-[38rem] text-[0.9rem] leading-[1.6]">{HERO_CALL.summary}</p>
          <p className="mt-[0.7rem] text-[0.8rem] text-olive">{HERO_CALL.forKids}</p>
        </div>
        <div className="flex flex-col items-start gap-[0.55rem] border-t-2 border-ink pt-4">
          <p className="font-heading text-[clamp(2.4rem,6vw,3.5rem)] font-extrabold leading-[0.9] tracking-[-0.05em] [&_span]:font-mono [&_span]:text-[0.68rem] [&_span]:font-medium [&_span]:tracking-[0.12em] [&_span]:uppercase">
            {formatRand(HERO_CALL.price)}
            <span> / 30 min</span>
          </p>
          <p className="font-mono text-[0.64rem] tracking-[0.08em] uppercase text-olive">{HERO_CALL.credit}</p>
          <MeyButton element="lightning" href="/book" size="lg">
            Book a Hero&apos;s Call
          </MeyButton>
        </div>
      </MeyCard>

      <div className="mt-4 grid gap-4 min-[900px]:grid-cols-[repeat(2,minmax(0,1fr))]">
        <OfferCard offer={ORIGIN_STORY} />
        <OfferCard offer={HERO_JOURNEY} />
      </div>

      <p className="mpp-section-note">
        A 50% deposit holds the place. The balance is due before the first session. Packages are
        valid for eight weeks. Reschedule with 48 hours&apos; notice.
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------ how */

export function MeyPowerProcess() {
  return (
    <section id="how" className="mpp-section">
      <MeyPowerFileHead
        tab="How it works"
        title="From first call to the Hero Map."
        lede="No auditions, no surprise fees, no mystery. Four steps from the first conversation to something your child can point to."
      />
      <div className="grid gap-4 md:grid-cols-[repeat(4,minmax(0,1fr))]">
        {PROCESS_KIDS.map((step) => (
          <div key={step.step} className="relative border-t-2 border-foreground pt-[0.9rem]">
            <span className="inline-flex size-8 items-center justify-center rounded-full border-2 border-ink bg-primary font-mono text-[0.7rem] font-semibold text-ink">{step.step}</span>
            <h3 className="mt-[0.65rem] font-heading text-[1.1rem] font-extrabold tracking-[-0.02em]">{step.title}</h3>
            <p className="mt-[0.35rem] text-[0.82rem] leading-[1.55] text-muted-foreground">{step.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- evidence */

export function MeyPowerChanges() {
  return (
    <section id="evidence" className="mpp-section">
      <MeyPowerFileHead
        tab="The evidence"
        title="What changes."
        lede="We are new, so the proof is the method and the artifacts — not borrowed quotes. The first six Charter Crew families will build the real evidence with us."
      />

      <div className="grid gap-4 md:grid-cols-[repeat(3,minmax(0,1fr))]">
        {CHANGES_KIDS.map((change, i) => (
          <MeyCard key={change.title} element="lightning" className="mpp-note-card">
            <span className="inline-flex size-[2.4rem] items-center justify-center rounded-[0.6rem] border-2 border-ink bg-primary font-mono text-[0.68rem] font-semibold text-ink">{String(i + 1).padStart(2, "0")}</span>
            <h3>{change.title}</h3>
            <p>{change.text}</p>
          </MeyCard>
        ))}
      </div>

      <MeyCard element="lightning" className="mt-4" style={PANEL_PAD}>
        <MeyPowerEyebrow>The Hero Map</MeyPowerEyebrow>
        <p className="mt-[0.4rem] text-[0.88rem] leading-[1.55] text-muted-foreground">
          One page. Four questions. A map your child can keep and add to.
        </p>
        <div className="mt-4 grid grid-cols-[repeat(2,minmax(0,1fr))] overflow-hidden rounded-[0.8rem] border-2 border-foreground bg-card">
          {[
            ["What lights me up", "The thing I would do anyway."],
            ["What I'm good at", "The strength I bring to a room."],
            ["My villains", "The story that gets in the way."],
            ["My next mission", "One small rep this week."],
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

/* ------------------------------------------------------------- testimonials */

function QuoteCard({ testimonial }: { testimonial: Testimonial }) {
  return (
    <MeyCard element="lightning" className="mpp-quote">
      <MeyTag element="lightning" variant="outline">
        Sample story
      </MeyTag>
      <blockquote>&ldquo;{testimonial.quote}&rdquo;</blockquote>
      <p className="mt-auto border-t-[1.5px] border-dashed border-[color-mix(in_srgb,var(--color-foreground)_22%,transparent)] pt-[0.6rem] font-mono text-[0.6rem] tracking-[0.1em] uppercase text-muted-foreground">{testimonial.attribution}</p>
    </MeyCard>
  );
}

export function MeyPowerCharterCrew() {
  const stories = TESTIMONIALS.filter((testimonial) => testimonial.track === "kids");

  return (
    <section id="charter-crew" className="mpp-section">
      <MeyPowerFileHead
        tab="Charter Crew"
        title="The first six families."
        lede="Real stories will land here. The cards below are sample layouts — the first Charter Crew families get a longer feedback interview so we can replace them with the real thing."
      />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
        {stories.map((testimonial) => (
          <QuoteCard key={testimonial.quote} testimonial={testimonial} />
        ))}
      </div>

      <div className="mt-[1.4rem] flex flex-wrap items-center gap-4 [&_span]:font-mono [&_span]:text-[0.62rem] [&_span]:tracking-[0.1em] [&_span]:uppercase [&_span]:text-muted-foreground">
        <MeyButton element="lightning" href="/book" size="lg">
          Join the Charter Crew
        </MeyButton>
        <span>Same price. Extra feedback. Real stories later.</span>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- adults */

export function MeyPowerAdultsTeaser() {
  return (
    <section className="mpp-section">
      <MeyPowerFileHead
        tab="Grown-ups"
        title="You're allowed to want more."
        lede="The same practice, a different room. If you are the adult who is functioning but flat, the Hero's Journey is for you."
      />
      <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-foreground pt-[1.2rem] [&_p]:max-w-[38rem] [&_p]:text-[0.9rem] [&_p]:leading-[1.6] [&_p]:text-muted-foreground">
        <p>
          Burnout, purpose, confidence, the next step. Four sessions, one direction, a 30-day plan
          you can actually run.
        </p>
        <MeyButton element="lightning" href="/adults" size="lg">
          See the Hero&apos;s Journey
        </MeyButton>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- studio */

export function MeyPowerStudio() {
  return (
    <section id="studio" className="mpp-section">
      <MeyPowerFileHead
        tab="The studio"
        title="A small practice in Bellville."
        lede="One-to-one coaching, by appointment. A quiet room, a visible door, and a parent-first process."
      />

      <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="relative overflow-hidden rounded-[1.1rem] border-[3px] border-ink bg-ink p-[1.4rem] text-paper shadow-[6px_6px_0_var(--color-primary)]">
          <div className="w-[88px]">
            <MeyEye element="lightning" crop fluid emblem label="MeyPower bolt and eye" />
          </div>
          <p className="mt-5 font-mono text-[0.62rem] uppercase tracking-[0.16em] text-white/60">
            Base
          </p>
          <p className="mt-[1.2rem] font-heading text-[clamp(1.6rem,4vw,2.3rem)] font-extrabold leading-[0.98] tracking-[-0.03em]">{CONTACT.street}</p>
          <p className="mt-[0.55rem] max-w-[26rem] text-[0.82rem] leading-[1.55] text-[rgb(255_255_255/0.66)]">
            {CONTACT.addressNote} Sessions are one-to-one. We do not provide transport.
          </p>
        </div>

        <div className="space-y-5">
          <MeyCard element="lightning">
            <MeyPowerEyebrow>The facts</MeyPowerEyebrow>
            <dl className="mt-4 grid gap-[0.8rem]">
              <div className="mpp-fact">
                <dt>Ages</dt>
                <dd>Kids 7–14 · Adults 18–45</dd>
              </div>
              <div className="mpp-fact">
                <dt>Format</dt>
                <dd>1:1 · 60-minute sessions</dd>
              </div>
              <div className="mpp-fact">
                <dt>Hours</dt>
                <dd>{CONTACT.hours}</dd>
              </div>
              <div className="mpp-fact">
                <dt>Capacity</dt>
                <dd>Four coaching slots a week</dd>
              </div>
              <div className="mpp-fact">
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${CONTACT.email}`} className="underline">
                    {CONTACT.email}
                  </a>
                </dd>
              </div>
            </dl>
          </MeyCard>

          <div className="rounded-[1rem] border-2 border-ink bg-primary px-[1.2rem] py-[1.1rem] text-ink shadow-[4px_4px_0_#0a0a0a] [&_.mpp-eyebrow]:text-ink [&_li::before]:font-bold [&_li::before]:leading-[1.5] [&_li::before]:text-ink [&_li::before]:content-['✓'] [&_li]:flex [&_li]:gap-[0.55rem] [&_li]:text-[0.82rem] [&_li]:leading-[1.5] [&_ul]:mt-[0.7rem] [&_ul]:grid [&_ul]:gap-2">
            <MeyPowerEyebrow>The parent deal</MeyPowerEyebrow>
            <ul>
              <li>A parent or guardian completes the booking and signs the consent form first.</li>
              <li>You sign your child in and out at the door.</li>
              <li>You are welcome to stay for the first session.</li>
              <li>All communication about your child goes through you.</li>
              <li>No transport. No child photos on the site without separate consent.</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
        <MeyCard element="lightning" style={CARD_BLEED} className="overflow-hidden">
          <div className="flex min-h-[15rem] flex-col items-start justify-between gap-6 bg-ink p-6 text-paper">
            <div className="w-20">
              <MeyEye element="lightning" crop fluid emblem label="MeyPower bolt and eye" />
            </div>
            <p className="mt-auto font-heading text-[clamp(1.7rem,4vw,2.4rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">MeyPower Academy</p>
            <p className="mt-[0.35rem] font-mono text-[0.62rem] tracking-[0.14em] uppercase text-[rgb(255_255_255/0.58)]">Bellville · Cape Town</p>
          </div>
        </MeyCard>

        <div>
          <MeyPowerEyebrow>The practice</MeyPowerEyebrow>
          <h3 className="mpp-subtitle mt-2">
            {FOUNDER.name || "Why MeyPower exists."}
          </h3>
          <p className="mpp-lede mt-3">{FOUNDER.bio}</p>
          <p className="mt-4 font-mono text-[0.66rem] uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
            {FOUNDER.role}
          </p>
        </div>
      </div>
    </section>
  );
}
