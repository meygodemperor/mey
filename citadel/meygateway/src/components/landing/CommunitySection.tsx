import { MeyButton } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { FoundingButton } from "./FoundingButton";

/** Community: Discord, the portfolio, and the agency. */
export function CommunitySection() {
  return (
    <section id="community" className="relative overflow-clip border-t border-gw-line py-[clamp(5rem,10vw,9rem)] text-center [&::before]:pointer-events-none [&::before]:absolute [&::before]:inset-x-[-10%] [&::before]:top-[-30%] [&::before]:bottom-auto [&::before]:h-[90%] [&::before]:bg-[radial-gradient(ellipse_at_50%_40%,rgb(145_70_239/0.16),transparent_60%)] [&::before]:content-[''] [&_.gw-kicker]:justify-center" aria-labelledby="gw-community-title">
      <div className="gw-container">
        <p className="gw-kicker">{SITE.community.kicker}</p>
        <h2 id="gw-community-title" className="mx-auto mt-5 max-w-[20ch] text-[clamp(2.4rem,5.6vw,5rem)]">
          {SITE.community.titleLead} <em>{SITE.community.titleMark}</em>
        </h2>
        <p className="mx-auto mt-6 max-w-[58ch] text-[1rem] leading-[1.72] text-gw-dim">{SITE.community.lede}</p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-[0.8rem]">
          <FoundingButton
            label={SITE.community.discord.label}
            note={SITE.community.discord.note}
            href={SITE.discordUrl}
            size="lg"
            variant="default"
            buttonClassName="border-gw-accent bg-gw-accent text-white hover:border-[#a35cff] hover:bg-[#a35cff]"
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
            href={SITE.community.fund.href}
            size="lg"
            variant="outline"
            className="gw-cta gw-cta-ghost"
          >
            {SITE.community.fund.label} <span aria-hidden="true">↓</span>
          </MeyButton>
        </div>

        <a href={SITE.community.fuel.href} className="mt-[1.35rem] inline-flex items-center gap-2 font-label text-[0.6rem] tracking-[0.16em] uppercase text-gw-dim no-underline transition-colors duration-150 hover:text-gw-bone">
          {SITE.community.fuel.label} <span aria-hidden="true">→</span>
        </a>

        <dl className="mx-auto mt-11 grid max-w-[640px] grid-cols-[repeat(3,minmax(0,1fr))] border-y border-gw-line max-sm:grid-cols-[minmax(0,1fr)] max-sm:border-b-0">
          {SITE.community.terms.map((term) => (
            <div key={term.label} className="flex flex-col-reverse gap-[0.15rem] border-r border-gw-line px-2 py-[1.1rem] last:border-r-0 max-sm:flex-row max-sm:items-baseline max-sm:justify-between max-sm:border-r-0 max-sm:border-b max-sm:border-gw-line">
              <dt className="font-label text-[0.53rem] tracking-[0.18em] uppercase text-gw-dim">{term.label}</dt>
              <dd className="m-0 font-heading text-[1.9rem] leading-none font-semibold text-gw-accent-2 max-sm:text-[1.6rem]">{term.value}</dd>
            </div>
          ))}
        </dl>

        <p className="mx-auto mt-8 max-w-[62ch] text-[0.68rem] leading-[1.7] text-gw-faint">{SITE.community.disclaimer}</p>
      </div>
    </section>
  );
}

export default CommunitySection;
