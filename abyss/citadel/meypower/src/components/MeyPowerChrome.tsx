"use client";

import { useState, type ReactNode } from "react";
import { MeyButton, MeyEye, MeyShell, MeyWordmark, cn } from "@meymatrix/ui";
import { CONTACT, HERO_CODE, NAV_ITEMS, type Faq } from "@/lib/content";
import MeyPowerNav from "./MeyPowerNav";

/* --------------------------------------------------------------- helpers */

export function MeyPowerFileHead({
  tab,
  title,
  lede,
  as: Heading = "h2",
}: {
  tab: string;
  title: string;
  lede?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className="mb-8 flex flex-col items-start gap-[0.9rem]">
      <span className="inline-block -rotate-[1.5deg] border-2 border-ink bg-primary px-[0.6rem] py-[0.22rem] font-mono text-[0.68rem] font-semibold tracking-[0.16em] text-ink uppercase shadow-[2px_2px_0_#0a0a0a]">{tab}</span>
      <Heading className="mpp-title">{title}</Heading>
      {lede ? <p className="mpp-lede">{lede}</p> : null}
    </div>
  );
}

export function MeyPowerEyebrow({ children }: { children: ReactNode }) {
  return <p className="mpp-eyebrow">{children}</p>;
}

/* ------------------------------------------------------------------ shell */

export function MeyPowerPageShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      element="lightning"
      nav={() => <MeyPowerNav />}
      footer={() => <MeyPowerFooter />}
    >
      {children}
    </MeyShell>
  );
}

/* ------------------------------------------------------------------- code */

export function MeyPowerCode({
  id = "code",
  tab = "The code",
  title = "Find. Train. Use. Show.",
  lede = "The method is simple enough to remember and specific enough to use. It works for a nine-year-old and a thirty-nine-year-old.",
  className,
}: {
  id?: string;
  tab?: string;
  title?: string;
  lede?: string;
  className?: string;
}) {
  return (
    <section id={id} className={cn("mpp-section", className)}>
      <MeyPowerFileHead tab={tab} title={title} lede={lede} />
      <div className="grid gap-4 md:grid-cols-[repeat(4,minmax(0,1fr))]">
        {HERO_CODE.map((step) => (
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

/* -------------------------------------------------------------------- faq */

export function MeyPowerFaq({
  faqs,
  id = "faq",
  tab = "Questions",
  title = "Questions parents ask.",
  lede = "The short answers. If yours is not here, email us.",
}: {
  faqs: Faq[];
  id?: string;
  tab?: string;
  title?: string;
  lede?: string;
}) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id={id} className="mpp-section">
      <MeyPowerFileHead tab={tab} title={title} lede={lede} />
      <div className="mx-auto mt-8 max-w-3xl space-y-[0.7rem]">
        {faqs.map((faq, i) => {
          const isOpen = open === i;
          const answerId = `faq-answer-${id}-${i}`;
          return (
            <div key={faq.q} className="overflow-hidden rounded-[0.9rem] border-2 border-foreground bg-card">
              <button
                type="button"
                className="mpp-faq__button"
                aria-expanded={isOpen}
                aria-controls={answerId}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span>{faq.q}</span>
                <span aria-hidden="true" className="flex-none font-mono text-[1.1rem] text-muted-foreground">{isOpen ? "−" : "+"}</span>
              </button>
              <div id={answerId} className="border-t-[1.5px] border-dashed border-[color-mix(in_srgb,var(--color-foreground)_22%,transparent)] px-[1.1rem] pt-[0.9rem] pb-4 text-[0.86rem] leading-[1.65] text-muted-foreground" hidden={!isOpen}>
                {faq.a}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- footer */

export function MeyPowerFooter() {
  return (
    <footer className="mpp-footer mt-8 px-6 pb-10 pt-12">
      <div className="mx-auto max-w-[1200px]">
        <div className="grid gap-10 md:grid-cols-[1.3fr_0.8fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="block w-12 shrink-0">
                <MeyEye element="lightning" crop fluid emblem label="MeyPower bolt and eye" />
              </span>
              <MeyWordmark element="lightning" mode="dark" className="text-2xl" />
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/65">
              Superhero life coaching for kids 7–14 and adults 18–45. Find the thing that lights you
              up, train it, use it, show it.
            </p>
            <p className="mt-4 font-mono text-[0.64rem] uppercase tracking-[0.14em] text-white/55">
              Bellville · Cape Town
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-col gap-2 text-sm">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
            <a href="/book">Book a Hero&apos;s Call</a>
            <a href="/privacy">Privacy</a>
            <a href="/terms">Terms</a>
            <a href="/consent">Parent consent</a>
          </nav>

          <div>
            <p className="font-mono text-[0.64rem] uppercase tracking-[0.14em] text-white/55">
              Start here
            </p>
            <a
              href={`mailto:${CONTACT.email}`}
              className="mt-2 block text-sm break-all text-white/80"
            >
              {CONTACT.email}
            </a>
            <MeyButton element="lightning" href="/book" size="sm" className="mt-4">
              Book a Hero&apos;s Call
            </MeyButton>
            <p className="mt-4 text-xs leading-relaxed text-white/55">
              Independent coaching practice. Coaching is not therapy. Sessions by appointment.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-5 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © 2026 <MeyWordmark element="lightning" mode="dark" className="text-xs" /> Academy ·
            Bellville, Cape Town
          </p>
          <p>Kids 7–14 · Adults 18–45 · Four coaching slots a week</p>
        </div>
      </div>
    </footer>
  );
}
