import { SITE } from "@/lib/site";
import { paypalHref } from "@/lib/funding";
import { JesusChristText } from "@/components/brand/JesusChristName";
import { FoundingButton } from "./FoundingButton";

/** The separate personal ask: a machine for the work. */
export function GamingPCSection() {
  return (
    <section id="gaming-pc" className="relative overflow-clip border-t border-gw-line py-[clamp(4rem,8vw,7rem)] text-center [&::before]:pointer-events-none [&::before]:absolute [&::before]:inset-x-[-10%] [&::before]:top-[-30%] [&::before]:bottom-auto [&::before]:h-[90%] [&::before]:bg-[radial-gradient(ellipse_at_50%_40%,rgb(145_70_239/0.16),transparent_60%)] [&::before]:content-[''] [&_.gw-kicker]:justify-center" aria-labelledby="gw-gaming-title">
      <div className="gw-container">
        <p className="gw-kicker">{SITE.gamingPc.kicker}</p>
        <h2 id="gw-gaming-title" className="mx-auto mt-[1.1rem] max-w-[22ch] font-heading text-[clamp(2.1rem,4.6vw,4rem)] leading-[0.96] font-bold tracking-[-0.02em] text-balance [&_em]:font-normal [&_em]:not-italic [&_em]:text-gw-accent-2">
          <JesusChristText text={SITE.gamingPc.title} />{" "}
          <em>{SITE.gamingPc.titleMark}</em>
        </h2>
        <p className="mx-auto mt-6 max-w-[58ch] text-[1rem] leading-[1.72] text-gw-dim">{SITE.gamingPc.lede}</p>
        <p className="mt-[1.15rem] font-label text-[0.6rem] tracking-[0.16em] uppercase text-gw-accent-2">{SITE.gamingPc.funding}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-[0.8rem]">
          <FoundingButton
            label={SITE.gamingPc.cta.label}
            note={SITE.gamingPc.note}
            href={paypalHref(SITE.gamingPc.cta.item)}
            size="lg"
            variant="default"
            buttonClassName="border-gw-accent bg-gw-accent text-white hover:border-[#a35cff] hover:bg-[#a35cff]"
          />
        </div>
        <p className="mx-auto mt-8 max-w-[62ch] text-[0.68rem] leading-[1.7] text-gw-faint">{SITE.gamingPc.small}</p>
      </div>
    </section>
  );
}

export default GamingPCSection;
