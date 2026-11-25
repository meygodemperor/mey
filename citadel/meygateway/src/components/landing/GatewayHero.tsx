import { MeyButton, MeyGateway, MeyWordmark } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { JesusChristText } from "@/components/brand/JesusChristName";

/** The gate, the claim, the fund. */
export function GatewayHero() {
  return (
    <section className="relative flex min-h-[calc(100svh-57px)] items-center overflow-clip py-[clamp(2.75rem,6vw,5.25rem)] max-sm:min-h-0 max-sm:pt-10" aria-labelledby="gw-hero-title">
      <div className="pointer-events-none absolute inset-[-20%_-10%_auto] h-[120%] bg-[radial-gradient(ellipse_at_70%_42%,rgb(145_70_239/0.18),transparent_46%),radial-gradient(ellipse_at_18%_8%,rgb(145_70_239/0.08),transparent_42%)]" aria-hidden="true" />

      <div className="gw-container relative grid items-center gap-[clamp(2.75rem,6vw,4.5rem)] min-[980px]:grid-cols-[minmax(0,1.06fr)_minmax(340px,0.72fr)] min-[980px]:gap-[clamp(3rem,5vw,5rem)]">
        <div className="max-w-[680px] animate-[gw-hero-in_0.75s_cubic-bezier(0.22,1,0.36,1)_both]">
          <p className="gw-kicker">{SITE.hero.kicker}</p>

          <MeyWordmark element="way" className="mt-[1.1rem] flex text-[clamp(2rem,3.5vw,2.9rem)]" />

          <h1 id="gw-hero-title" className="mt-[1.05rem] max-w-[16ch] font-heading text-[clamp(2.65rem,5.2vw,4.65rem)] leading-[0.93] font-bold tracking-[-0.028em] text-balance max-sm:max-w-full [&_em]:mt-[0.12em] [&_em]:block [&_em]:font-normal [&_em]:text-gw-accent-2 [&_em]:not-italic [&_em]:[text-shadow:0_0_44px_rgb(145_70_239/0.32)]">
            {SITE.hero.titleLead} <em>{SITE.hero.titleMark}</em>
          </h1>

          <p className="mt-6 max-w-[55ch] text-[clamp(0.98rem,1.15vw,1.08rem)] leading-[1.72] text-gw-dim">
            <JesusChristText text={SITE.hero.lede} />
          </p>

          <div className="mt-[1.9rem] flex flex-wrap items-center gap-[0.8rem]">
            <MeyButton
              element="way"
              href={SITE.hero.primaryCta.href}
              size="lg"
              className="gw-cta"
            >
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

          <ul className="mt-[1.8rem] grid max-w-[35rem] list-none grid-cols-[repeat(3,minmax(0,1fr))] gap-[0.8rem] border-t border-gw-line px-0 pt-4 max-sm:grid-cols-[minmax(0,1fr)] max-sm:gap-[0.65rem]">
            {SITE.hero.stats.map((stat) => (
              <li key={stat.label} className="flex min-w-0 flex-col gap-[0.18rem] max-sm:flex-row max-sm:items-baseline max-sm:justify-between max-sm:gap-4 max-sm:border-b max-sm:border-gw-line max-sm:pb-[0.55rem] max-sm:last:border-b-0 max-sm:last:pb-0">
                <strong className="font-heading text-[clamp(1rem,1.5vw,1.28rem)] leading-none font-semibold text-gw-accent-2">{stat.value}</strong>
                <span className="font-label text-[0.5rem] leading-[1.4] tracking-[0.16em] uppercase text-gw-faint">{stat.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative w-[min(100%,396px)] justify-self-center max-[979px]:w-[min(100%,360px)] max-sm:w-[min(100%,330px)] [&::before]:pointer-events-none [&::before]:absolute [&::before]:inset-[-14%_-20%] [&::before]:bg-[radial-gradient(ellipse_at_50%_46%,rgb(145_70_239/0.24),transparent_66%)] [&::before]:blur-[8px] [&::before]:content-['']">
          <div className="relative mb-[0.65rem] flex justify-between gap-4 font-label text-[0.53rem] tracking-[0.21em] uppercase text-gw-faint">
            <span>The gate</span>
            <span>Rev. 2.0</span>
          </div>
          <MeyGateway
            fluid
            className="relative block w-full"
            label="The MeyGateway — twelve enterprises, one body"
          />
          <span className="relative mt-[1.1rem] flex justify-center text-[clamp(1.5rem,2.7vw,2.2rem)]" aria-hidden="true">
            <MeyWordmark element="way" />
          </span>
          <p className="relative mt-[0.8rem] text-center font-label text-[0.55rem] tracking-[0.28em] uppercase text-gw-dim">One body · Twelve eyes</p>
        </div>
      </div>
    </section>
  );
}

export default GatewayHero;
