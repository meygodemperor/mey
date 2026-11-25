import { MeyButton } from "@meymatrix/ui";
import { LAYERS } from "@/lib/enterprises";
import { SITE } from "@/lib/site";
import { GodEmperorText } from "@/components/brand/GodEmperorName";
import { InvestmentTable } from "./InvestmentTable";

/** The fund: the portfolio, the table, the body metaphor. */
export function FundSection() {
  return (
    <section id="the-fund" className="gw-section relative overflow-clip border-t border-gw-line" aria-labelledby="gw-fund-title">
      <div className="gw-container">
        <div className="grid gap-[1.75rem] min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,0.72fr)] min-[900px]:items-end min-[900px]:gap-[clamp(2rem,5vw,5rem)]">
          <div className="[&_.gw-h2]:mt-4 [&_.gw-h2]:max-w-[24ch] [&_.gw-h2]:text-[clamp(1.95rem,4vw,3.35rem)]">
            <p className="gw-kicker">{SITE.fund.kicker}</p>
            <h2 id="gw-fund-title" className="gw-h2">
              {SITE.fund.titleLead} <em>{SITE.fund.titleMark}</em>
            </h2>
          </div>
          <div>
            <p className="m-0 max-w-[50ch] text-[1rem] leading-[1.72] text-gw-dim">{SITE.fund.lede}</p>
            <p className="mt-[1.1rem] font-label text-[0.56rem] tracking-[0.2em] uppercase text-gw-accent-2">
              <GodEmperorText text={SITE.fund.attribution} />
            </p>
          </div>
        </div>

        <InvestmentTable />

        <p className="mt-4 max-w-[72ch] text-[0.68rem] leading-[1.65] text-gw-faint">{SITE.fund.tableNote}</p>
        <p className="mt-4 max-w-[72ch] text-[0.68rem] leading-[1.65] text-gw-faint">{SITE.fund.paypalNote}</p>

        <div className="mt-[clamp(2.5rem,5vw,4rem)] border-t border-gw-line pt-[clamp(1.5rem,3vw,2rem)]">
          <div className="[&_.gw-h2]:mt-[0.7rem] [&_.gw-h2]:text-[clamp(1.5rem,3vw,2.35rem)] [&_.gw-h2]:leading-none [&_.gw-h2]:tracking-[-0.015em] [&_.gw-h2_em]:font-normal [&_.gw-h2_em]:not-italic [&_.gw-h2_em]:text-gw-accent-2">
            <p className="gw-kicker">{SITE.fund.pool.kicker}</p>
            <h3 className="gw-h2">
              {SITE.fund.pool.titleLead} <em>{SITE.fund.pool.titleMark}</em>
            </h3>
          </div>
          <ol className="m-0 mt-[clamp(1.5rem,3vw,2.25rem)] grid list-none gap-px border border-gw-line bg-gw-line p-0 min-[820px]:grid-cols-[repeat(3,minmax(0,1fr))]">
            {SITE.fund.pool.steps.map((step) => (
              <li key={step.n} className="flex flex-col gap-[0.55rem] bg-gw-void-2 px-[1.25rem] pt-[1.15rem] pb-[1.35rem]">
                <span className="font-label text-[0.55rem] tracking-[0.2em] text-gw-accent-2">{step.n}</span>
                <strong className="font-heading text-[1.05rem] font-semibold tracking-[0.01em]">{step.title}</strong>
                <p className="m-0 text-[0.76rem] leading-[1.65] text-gw-dim">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-[1.6rem]">
          <MeyButton
            element="way"
            href={SITE.fund.cta.href}
            variant="outline"
            className="gw-cta gw-cta-ghost"
          >
            {SITE.fund.cta.label} <span aria-hidden="true">↓</span>
          </MeyButton>
        </div>

        <div className="mt-[clamp(2.75rem,5vw,4rem)] flex flex-wrap items-end justify-between gap-x-12 gap-y-5 border-t border-gw-line pt-[clamp(1.25rem,2.5vw,1.8rem)]">
          <p className="m-0 font-heading text-[clamp(1.5rem,3vw,2.3rem)] leading-[0.95] font-semibold tracking-[-0.02em]">
            One body. <span className="text-gw-dim">Twelve eyes.</span>
          </p>
          <p className="m-0 flex max-w-[52rem] flex-wrap items-center gap-x-0 gap-y-[0.4rem] font-label text-[0.56rem] tracking-[0.17em] uppercase text-gw-dim [&_span]:inline-flex [&_span]:items-center [&_span:not(:last-child)]:after:mx-[0.65rem] [&_span:not(:last-child)]:after:text-gw-accent [&_span:not(:last-child)]:after:content-['·']">
            {LAYERS.map((layer) => (
              <span key={layer}>{layer}</span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}

export default FundSection;
