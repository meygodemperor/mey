import { MeyButton, MeyWordmark } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { JesusChristText } from "@/components/brand/JesusChristName";
import { GatewayMandala, type SerializedStates } from "@/components/GatewayMandala";

/**
 * The gate, the claim, and the mandala — the app's first screen.
 * The twelve-eye way mandala sits centre-stage above the fold with
 * the PROD | DEV toggle directly above it; scrolling starts after.
 */
export function GatewayHero({ states }: { states: SerializedStates }) {
  return (
    <section
      className="relative flex flex-col items-center overflow-clip px-4 pt-[clamp(5.75rem,9vw,7.5rem)] pb-[clamp(3rem,6vw,5rem)] text-center"
      aria-labelledby="gw-hero-title"
    >
      <div
        className="pointer-events-none absolute inset-[-20%_-10%_auto] h-[120%] bg-[radial-gradient(ellipse_at_70%_42%,color-mix(in_srgb,var(--mey-accent)_18%,transparent),transparent_46%),radial-gradient(ellipse_at_18%_8%,color-mix(in_srgb,var(--mey-accent)_8%,transparent),transparent_42%)]"
        aria-hidden="true"
      />

      <div className="relative flex flex-col items-center">
        <p className="gw-kicker [&]:justify-center">{SITE.hero.kicker}</p>

        <MeyWordmark element="way" className="mt-[1.1rem] flex text-[clamp(2rem,3.5vw,2.9rem)]" />

        <h1
          id="gw-hero-title"
          className="mt-[0.9rem] max-w-[22ch] font-heading text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[0.93] font-bold tracking-[-0.028em] text-balance [&_em]:mt-[0.12em] [&_em]:block [&_em]:font-normal [&_em]:text-gw-accent-2 [&_em]:not-italic [&_em]:[text-shadow:0_0_44px_color-mix(in_srgb,var(--mey-accent)_32%,transparent)]"
        >
          {SITE.hero.titleLead} <em>{SITE.hero.titleMark}</em>
        </h1>
      </div>

      <div className="relative mt-[clamp(1.25rem,3vw,2rem)]">
        <GatewayMandala states={states} />
      </div>

      <div className="relative mt-[clamp(2rem,4vw,3rem)] flex max-w-[680px] flex-col items-center">
        <p className="m-0 max-w-[55ch] text-[clamp(0.98rem,1.15vw,1.08rem)] leading-[1.72] text-gw-dim">
          <JesusChristText text={SITE.hero.lede} />
        </p>

        <div className="mt-[1.9rem] flex flex-wrap items-center justify-center gap-[0.8rem]">
          <MeyButton element="way" href={SITE.hero.primaryCta.href} size="lg" className="gw-cta">
            {SITE.hero.primaryCta.label} <span aria-hidden="true">→</span>
          </MeyButton>
          <MeyButton
            element="way"
            href={SITE.hero.secondaryCta.href}
            size="lg"
            variant="outline"
            className="gw-cta gw-cta-ghost"
          >
            {SITE.hero.secondaryCta.label}
          </MeyButton>
        </div>

        <ul className="mt-[1.8rem] grid w-full max-w-[35rem] list-none grid-cols-[repeat(3,minmax(0,1fr))] gap-[0.8rem] border-t border-gw-line px-0 pt-4 max-sm:grid-cols-[minmax(0,1fr)] max-sm:gap-[0.65rem]">
          {SITE.hero.stats.map((stat) => (
            <li
              key={stat.label}
              className="flex min-w-0 flex-col items-center gap-[0.18rem] max-sm:flex-row max-sm:justify-between max-sm:gap-4 max-sm:border-b max-sm:border-gw-line max-sm:pb-[0.55rem] max-sm:last:border-b-0 max-sm:last:pb-0"
            >
              <strong className="font-heading text-[clamp(1rem,1.5vw,1.28rem)] leading-none font-semibold text-gw-accent-2">
                {stat.value}
              </strong>
              <span className="font-label text-[0.5rem] leading-[1.4] tracking-[0.16em] uppercase text-gw-faint">
                {stat.label}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default GatewayHero;
