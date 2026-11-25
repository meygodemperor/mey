"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type TouchEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  MeyButton,
  MeyEye,
  MeyGateway,
  MeyGlyph,
  MeyWordmark,
} from "@meymatrix/ui";
import {
  ENTERPRISES,
  FUND_EQUITY,
  enterpriseAccent,
  type Enterprise,
} from "@/lib/enterprises";
import { SITE } from "@/lib/site";
import { paypalHref } from "@/lib/funding";
import { GodEmperorText } from "@/components/brand/GodEmperorName";
import { JesusChristText } from "@/components/brand/JesusChristName";
import { FoundingButton } from "@/components/landing/FoundingButton";
import { InvestmentTable } from "@/components/landing/InvestmentTable";

type SlideKind = "cover" | "about" | "fund" | "index" | "enterprise" | "gaming" | "community";

interface Slide {
  id: string;
  kind: SlideKind;
  label: string;
  enterprise?: Enterprise;
  number?: number;
}

const ENTERPRISE_OFFSET = 4;

const SLIDES: Slide[] = [
  { id: "cover", kind: "cover", label: "Awareness. Awaken. Transcend." },
  { id: "about", kind: "about", label: "About Me" },
  { id: "the-fund", kind: "fund", label: "The Fund" },
  { id: "the-twelve", kind: "index", label: "The Twelve" },
  ...ENTERPRISES.map((enterprise, index) => ({
    id: enterprise.element,
    kind: "enterprise" as const,
    label: enterprise.name,
    enterprise,
    number: index,
  })),
  { id: "gaming-pc", kind: "gaming", label: "Gaming PC" },
  { id: "community", kind: "community", label: "Community" },
];

const LAST = SLIDES.length - 1;

function clamp(value: number): number {
  return Math.max(0, Math.min(LAST, value));
}

/**
 * The pitch-deck mode. Full-viewport slides, keyboard/swipe navigation,
 * element deep links, a progress rail and print styles. Only `/deck` renders
 * it — the landing page never mounts it.
 */
export function GatewayDeck() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const deckRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);

  const goTo = useCallback((next: number) => setIndex(clamp(next)), []);
  const step = useCallback((delta: number) => setIndex((current) => clamp(current + delta)), []);

  // Read the deep link once, then lock the page to the viewport.
  useEffect(() => {
    const found = SLIDES.findIndex((slide) => slide.id === window.location.hash.replace(/^#/, ""));
    if (found >= 0) setIndex(found);
    setReady(true);

    const html = document.documentElement;
    const body = document.body;
    const previousBody = body.style.overflow;
    const previousHtml = html.style.overflow;
    body.style.overflow = "hidden";
    html.style.overflow = "hidden";
    deckRef.current?.focus({ preventScroll: true });

    return () => {
      body.style.overflow = previousBody;
      html.style.overflow = previousHtml;
    };
  }, []);

  // Keep the URL in step with the current slide so a deck link is shareable.
  useEffect(() => {
    if (!ready) return;
    const id = SLIDES[index]?.id;
    const hash = !id || id === "cover" ? "" : `#${id}`;
    window.history.replaceState(null, "", `${window.location.pathname}${hash}`);
  }, [index, ready]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      switch (event.key) {
        case "ArrowRight":
        case "ArrowDown":
        case "PageDown":
        case " ":
          event.preventDefault();
          step(1);
          break;
        case "ArrowLeft":
        case "ArrowUp":
        case "PageUp":
          event.preventDefault();
          step(-1);
          break;
        case "Home":
          event.preventDefault();
          goTo(0);
          break;
        case "End":
          event.preventDefault();
          goTo(LAST);
          break;
        case "Escape":
          event.preventDefault();
          router.push("/");
          break;
        default:
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo, router, step]);

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchX.current = event.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchX.current == null) return;
    const end = event.changedTouches[0]?.clientX ?? touchX.current;
    const delta = end - touchX.current;
    touchX.current = null;
    if (Math.abs(delta) < 48) return;
    step(delta < 0 ? 1 : -1);
  };

  const renderSlide = (slide: Slide) => {
    if (slide.kind === "cover") {
      return (
        <div className="grid items-center gap-8 min-[900px]:grid-cols-[minmax(0,1.1fr)_minmax(240px,0.62fr)] min-[900px]:gap-[clamp(2rem,5vw,5rem)]">
          <div className="max-w-[720px]">
            <p className="gw-kicker">MeyGateway · Pitch deck</p>
            <MeyWordmark element="way" className="mt-4 flex text-[clamp(1.8rem,2.8vw,2.5rem)]" />
            <h1 className="mt-4 mb-0 max-w-[16ch] font-heading text-[clamp(2.5rem,5.6vw,5rem)] font-bold leading-[0.91] tracking-[-0.03em] text-balance [&_em]:mt-[0.1em] [&_em]:block [&_em]:font-normal [&_em]:not-italic [&_em]:text-gw-accent-2 [&_em]:[text-shadow:0_0_42px_rgb(145_70_239/0.32)]">
              {SITE.hero.titleLead} <em>{SITE.hero.titleMark}</em>
            </h1>
            <p className="mt-[1.2rem] max-w-[48ch] text-[0.96rem] leading-[1.65] text-gw-dim">
              <GodEmperorText text={SITE.hero.deckLede} />
            </p>
            <div className="mt-6 flex flex-wrap gap-x-[1.2rem] gap-y-[0.4rem] font-label text-[0.54rem] tracking-[0.18em] uppercase text-gw-faint [&_span]:inline-flex [&_span]:items-center [&_span:not(:last-child)]:after:ml-[1.2rem] [&_span:not(:last-child)]:after:text-gw-accent [&_span:not(:last-child)]:after:content-['·']">
              {SITE.hero.stats.map((stat) => (
                <span key={stat.label}>
                  {stat.value} {stat.label}
                </span>
              ))}
            </div>
          </div>
          <div className="w-[min(100%,320px)] justify-self-center max-[899px]:w-[min(100%,210px)]" aria-hidden="true">
            <div className="relative border border-[rgb(145_70_239/0.3)] bg-[linear-gradient(180deg,rgb(145_70_239/0.08),rgb(7_6_10/0.16)_46%,rgb(145_70_239/0.05)),rgb(7_6_10/0.32)] p-[clamp(0.8rem,1.8vw,1.35rem)] shadow-[0_0_90px_rgb(145_70_239/0.14),inset_0_0_70px_rgb(145_70_239/0.05)] [&::before]:pointer-events-none [&::before]:absolute [&::before]:inset-[0.42rem] [&::before]:border [&::before]:border-[rgb(244_241_234/0.07)] [&::before]:content-['']">
              <MeyGateway emblem fluid label="The MeyGateway — twelve enterprises" />
            </div>
          </div>
        </div>
      );
    }

    if (slide.kind === "about") {
      return (
        <div className="mx-auto max-w-[1000px]">
          <p className="gw-kicker">{SITE.about.kicker}</p>
          <div className="mt-[clamp(1.25rem,3vw,2rem)] grid items-center gap-[clamp(1.5rem,4vw,3rem)] min-[760px]:grid-cols-[minmax(0,0.34fr)_minmax(0,1fr)]">
            <div className="max-w-[18rem] overflow-hidden border border-gw-line bg-gw-void-2">
              <Image
                src="/personal.jpeg"
                alt={SITE.about.signature}
                width={960}
                height={1280}
                sizes="30vw"
                className="block h-auto w-full"
              />
            </div>
            <div className="flex flex-col gap-[1.2rem] border-l border-gw-line pl-[clamp(0.5rem,2vw,1.5rem)]">
              <h2 className="m-0 w-full text-right font-logo text-[clamp(2.2rem,5vw,4rem)] font-bold leading-[0.88] tracking-[-0.02em] text-white [text-shadow:0_0_42px_rgb(255_255_255/0.12)]">{SITE.about.signature}</h2>
              <p className="m-0 max-w-[44ch] text-[clamp(1.15rem,2.3vw,1.8rem)] leading-[1.45] tracking-[-0.015em] text-gw-bone text-pretty">{SITE.about.quote}</p>
            </div>
          </div>
        </div>
      );
    }

    if (slide.kind === "fund") {
      return (
        <div className="mx-auto max-w-[1000px]">
          <p className="gw-kicker">{SITE.fund.kicker}</p>
          <h2 className="mb-0 mt-[0.9rem] max-w-[26ch] font-heading text-[clamp(2rem,4.2vw,3.6rem)] font-bold leading-[0.95] tracking-[-0.026em] text-balance [&_em]:font-normal [&_em]:not-italic [&_em]:text-[var(--accent-ink,var(--color-gw-accent-2))]">
            {SITE.fund.titleLead} <em>{SITE.fund.titleMark}</em>
          </h2>
          <p className="gw-slide-lede">{SITE.fund.lede}</p>
          <p className="mt-[0.9rem] font-label text-[0.52rem] tracking-[0.18em] uppercase text-gw-accent-2">
            <GodEmperorText text={SITE.fund.attribution} />
          </p>
          <InvestmentTable variant="deck" />
          <p className="mt-[0.7rem] mb-4 max-w-[72ch] text-[0.6rem] leading-[1.55] text-gw-faint">{SITE.fund.tableNote}</p>
          <p className="mt-[0.7rem] mb-4 max-w-[72ch] text-[0.6rem] leading-[1.55] text-gw-faint">{SITE.fund.paypalNote}</p>
          <MeyButton
            element="way"
            type="button"
            size="lg"
            variant="outline"
            className="gw-cta gw-cta-ghost"
            onClick={() => goTo(3)}
          >
            Choose an enterprise <span aria-hidden="true">→</span>
          </MeyButton>
        </div>
      );
    }

    if (slide.kind === "index") {
      return (
        <div className="mx-auto max-w-[1000px]">
          <p className="gw-kicker">The Twelve</p>
          <h2 className="gw-slide-title">
            One body. <em>Twelve eyes.</em>
          </h2>
          <div className="mt-[clamp(1.5rem,3vw,2.4rem)] grid grid-cols-[repeat(2,minmax(0,1fr))] border-t border-l border-gw-line min-[760px]:grid-cols-[repeat(3,minmax(0,1fr))] min-[1040px]:grid-cols-[repeat(4,minmax(0,1fr))]">
            {ENTERPRISES.map((enterprise, i) => (
              <button
                key={enterprise.element}
                type="button"
                className="flex min-h-[4.6rem] cursor-pointer items-center gap-[0.75rem] border-0 border-r border-b border-gw-line bg-transparent p-[0.8rem_0.85rem] text-left text-inherit transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--accent)_9%,transparent)]"
                style={{ ["--accent" as string]: enterpriseAccent(enterprise) }}
                onClick={() => goTo(ENTERPRISE_OFFSET + i)}
              >
                <span className="w-[18px] flex-none text-accent" aria-hidden="true">
                  <MeyGlyph element={enterprise.element} fluid />
                </span>
                <span className="flex min-w-0 flex-col gap-[0.15rem]">
                  <span className="font-label text-[0.46rem] tracking-[0.15em] text-gw-faint">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-[0.88rem] leading-none [&_.mey-wordmark]:leading-none">
                    <MeyWordmark element={enterprise.element} name={enterprise.suffix} />
                  </span>
                  <span className="font-label text-[0.44rem] tracking-[0.15em] uppercase text-gw-dim">{enterprise.layer}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (slide.kind === "enterprise" && slide.enterprise) {
      const enterprise = slide.enterprise;
      const accent = enterpriseAccent(enterprise);
      const number = (slide.number ?? 0) + 1;
      const side = (slide.number ?? 0) % 2 === 0 ? "right" : "left";
      return (
        <div
          className="grid items-center gap-[clamp(1.5rem,4vw,3rem)] min-[920px]:grid-cols-[minmax(0,1.08fr)_minmax(0,0.68fr)] min-[920px]:gap-[clamp(2rem,5vw,4.5rem)]"
          style={
            {
              "--accent": accent,
              "--accent-ink": `color-mix(in srgb, ${accent} 62%, #ffffff)`,
            } as CSSProperties
          }
        >
          <div className="max-w-[700px]">
            <div className="flex items-center gap-[0.8rem] font-label text-[0.55rem] tracking-[0.18em] uppercase text-gw-faint">
              <span>{String(number).padStart(2, "0")} / 12</span>
              <span className="border border-[color-mix(in_srgb,var(--accent)_38%,transparent)] px-[0.48rem] py-[0.2rem] text-[var(--accent-ink)]">{enterprise.layer}</span>
            </div>
            <h2 className="mt-[0.7rem] font-heading text-[clamp(2.1rem,4.2vw,3.5rem)] font-bold leading-[0.96] tracking-[-0.025em] [&_.mey-wordmark]:leading-none">
              <MeyWordmark element={enterprise.element} name={enterprise.suffix} />
            </h2>
            <dl className="m-0 mt-[1.1rem] grid gap-[0.85rem] min-[620px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[620px]:gap-x-[1.3rem]">
              <div>
                <dt>First Mission</dt>
                <dd>{enterprise.mission}</dd>
              </div>
              <div>
                <dt>Vision</dt>
                <dd>{enterprise.vision}</dd>
              </div>
            </dl>
            <p className="mt-[1.1rem] max-w-[67ch] text-[0.86rem] leading-[1.62] text-gw-dim">{enterprise.pitch}</p>
            <p className="mt-[0.9rem] border-t border-gw-line pt-[0.7rem] text-[0.74rem] leading-[1.45] text-gw-dim [&_span]:mr-[0.4rem] [&_span]:font-label [&_span]:text-[0.5rem] [&_span]:tracking-[0.16em] [&_span]:uppercase [&_span]:text-[var(--accent-ink)]">
              <span>Founding round</span>{" "}
              <GodEmperorText text={enterprise.foundingRound} />
            </p>
            <p className="mt-[0.55rem] font-label text-[0.5rem] tracking-[0.13em] uppercase text-gw-faint">
              {FUND_EQUITY}% equity · ${enterprise.raise.toLocaleString("en-US")} founding raise
            </p>
            <div className="mt-[0.85rem] border border-gw-line border-l-2 border-l-[var(--accent-ink,var(--color-gw-accent-2))] bg-[color-mix(in_srgb,var(--accent)_5%,transparent)] px-[0.85rem] py-[0.7rem]">
              <p className="m-0 font-label text-[0.46rem] tracking-[0.18em] uppercase text-[var(--accent-ink,var(--color-gw-accent-2))]">{SITE.seeding.kicker}</p>
              <p className="mt-[0.22rem] font-heading text-[0.85rem] font-semibold leading-[1.2] text-gw-bone">
                {enterprise.seedingReward}
              </p>
              <p className="mt-[0.25rem] text-[0.64rem] leading-[1.5] text-gw-dim">
                {enterprise.seedingRewardDetail}
              </p>
              <p className="mt-[0.4rem] font-label text-[0.46rem] leading-[1.55] tracking-[0.09em] uppercase text-gw-faint">{SITE.seeding.note}</p>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-[0.7rem]">
              <FoundingButton
                label={`Fund ${enterprise.name}`}
                note={`PayPal item: ${enterprise.name}`}
                href={paypalHref(enterprise.name)}
                accent={accent}
                ink={enterprise.ink}
              />
            </div>
          </div>
          <div className={`w-[min(100%,280px)] justify-self-center max-[919px]:w-[min(100%,180px)]${side === "left" ? " min-[920px]:order-[-1]" : ""}`}>
            <MeyEye
              element={enterprise.element}
              crop
              fluid
              emblem
              glow={`${accent}66`}
              label={`${enterprise.name} eye`}
            />
          </div>
        </div>
      );
    }

    if (slide.kind === "gaming") {
      return (
        <div className="gw-slide-ask">
          <p className="gw-kicker">{SITE.gamingPc.kicker}</p>
          <h2 className="mb-0 mt-[0.9rem] max-w-[20ch] font-heading text-[clamp(2.2rem,5vw,4.3rem)] font-bold leading-[0.95] tracking-[-0.026em] text-balance [&_em]:font-normal [&_em]:not-italic [&_em]:text-[var(--accent-ink,var(--color-gw-accent-2))]">
            <JesusChristText text={SITE.gamingPc.title} />{" "}
            <em>{SITE.gamingPc.titleMark}</em>
          </h2>
          <p className="gw-slide-lede">{SITE.gamingPc.lede}</p>
          <p className="mt-[0.9rem] font-label text-[0.52rem] tracking-[0.18em] uppercase text-gw-accent-2">{SITE.gamingPc.funding}</p>
          <div className="mt-[1.6rem] flex flex-wrap justify-center gap-[0.8rem]">
            <FoundingButton
              label={SITE.gamingPc.cta.label}
              note={SITE.gamingPc.note}
              href={paypalHref(SITE.gamingPc.cta.item)}
              size="lg"
              variant="default"
            />
          </div>
          <p className="mx-auto mt-6 max-w-[60ch] text-[0.62rem] leading-[1.65] text-gw-faint">{SITE.gamingPc.small}</p>
        </div>
      );
    }

    return (
      <div className="gw-slide-ask">
        <p className="gw-kicker">{SITE.community.kicker}</p>
        <h2 className="gw-slide-title">
          {SITE.community.titleLead} <em>{SITE.community.titleMark}</em>
        </h2>
        <p className="gw-slide-lede">{SITE.community.lede}</p>
        <div className="mt-[1.6rem] flex flex-wrap justify-center gap-[0.8rem]">
          <FoundingButton
            label={SITE.community.discord.label}
            note={SITE.community.discord.note}
            href={SITE.discordUrl}
            size="lg"
            variant="default"
          />
          <MeyButton
            element="way"
            href={SITE.redditUrl}
            size="lg"
            variant="outline"
            className="gw-cta gw-cta-ghost"
          >
            {SITE.community.reddit.label} <span aria-hidden="true">↗</span>
          </MeyButton>
          <MeyButton
            element="way"
            type="button"
            size="lg"
            variant="outline"
            className="gw-cta gw-cta-ghost"
            onClick={() => goTo(3)}
          >
            {SITE.community.fund.label}
          </MeyButton>
        </div>
        <a href="/#fire" className="mt-[1.35rem] inline-flex items-center gap-2 font-label text-[0.6rem] tracking-[0.16em] uppercase text-gw-dim no-underline transition-colors duration-150 hover:text-gw-bone">
          {SITE.community.fuel.label} <span aria-hidden="true">→</span>
        </a>
        <p className="mx-auto mt-6 max-w-[60ch] text-[0.62rem] leading-[1.65] text-gw-faint">{SITE.community.disclaimer}</p>
      </div>
    );
  };

  return (
    <div
      ref={deckRef}
      className="gw-deck"
      tabIndex={-1}
      role="region"
      aria-roledescription="slideshow"
      aria-label="MeyGateway pitch deck"
    >
      <header className="gw-deck__top">
        <a href="/" className="inline-flex min-w-0 items-center gap-4 no-underline" aria-label="MeyGateway — back to the site">
          <MeyWordmark element="way" className="text-[1rem]" />
          <span className="font-label text-[0.53rem] tracking-[0.22em] uppercase text-gw-faint">Pitch deck</span>
        </a>
        <a href="/" className="flex-none font-label text-[0.55rem] tracking-[0.18em] uppercase text-gw-dim no-underline transition-colors duration-150 hover:text-gw-bone">
          Exit deck <span aria-hidden="true">✕</span>
        </a>
      </header>

      <div
        className="gw-deck__stage"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {SLIDES.map((slide, i) => (
          <section
            key={slide.id}
            className="gw-slide"
            data-kind={slide.kind}
            data-active={i === index}
            aria-hidden={i !== index}
            aria-label={`${i + 1} of ${SLIDES.length}: ${slide.label}`}
          >
            <div className="gw-slide__inner">{renderSlide(slide)}</div>
          </section>
        ))}
      </div>

      <footer className="gw-deck__controls">
        <p className="m-0 flex-none font-label text-[0.58rem] tracking-[0.18em] text-gw-faint max-[620px]:text-[0.5rem] [&_strong]:font-medium [&_strong]:text-gw-bone">
          <strong>{String(index + 1).padStart(2, "0")}</strong> / {SLIDES.length}
        </p>

        <div className="flex flex-1 items-center gap-[3px] max-[620px]:gap-[0.5rem]" role="group" aria-label="Slide progress">
          {SLIDES.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              className="h-[2px] min-w-[4px] flex-1 cursor-pointer border-0 bg-[rgb(244_241_234/0.16)] p-0 transition-[background-color,box-shadow] duration-150 hover:bg-[rgb(244_241_234/0.4)] aria-[current=step]:bg-gw-accent aria-[current=step]:shadow-[0_0_10px_rgb(145_70_239/0.65)]"
              aria-label={`Slide ${i + 1}: ${slide.label}`}
              aria-current={i === index ? "step" : undefined}
              onClick={() => goTo(i)}
            />
          ))}
        </div>

        <div className="flex flex-none gap-[0.35rem]">
          <button
            type="button"
            className="inline-flex size-[2.1rem] items-center justify-center border border-gw-line bg-transparent text-[0.9rem] text-gw-bone transition-[background-color,border-color] duration-150 hover:border-gw-accent hover:bg-[rgb(145_70_239/0.16)] disabled:cursor-not-allowed disabled:opacity-28"
            onClick={() => step(-1)}
            disabled={index === 0}
            aria-label="Previous slide"
          >
            ←
          </button>
          <button
            type="button"
            className="inline-flex size-[2.1rem] items-center justify-center border border-gw-line bg-transparent text-[0.9rem] text-gw-bone transition-[background-color,border-color] duration-150 hover:border-gw-accent hover:bg-[rgb(145_70_239/0.16)] disabled:cursor-not-allowed disabled:opacity-28"
            onClick={() => step(1)}
            disabled={index === LAST}
            aria-label="Next slide"
          >
            →
          </button>
        </div>

        <p className="m-0 flex-none font-label text-[0.5rem] tracking-[0.15em] uppercase text-gw-faint max-[620px]:hidden" aria-hidden="true">
          ← → · Esc
        </p>
      </footer>

      <p className="sr-only" role="status" aria-live="polite">
        {`Slide ${index + 1} of ${SLIDES.length}: ${SLIDES[index]?.label ?? ""}`}
      </p>
    </div>
  );
}

export default GatewayDeck;
