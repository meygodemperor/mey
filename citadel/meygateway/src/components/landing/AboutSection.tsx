import Image from "next/image";
import { SITE } from "@/lib/site";

/** The founder's own word — a portrait and a testimony between hero and fund. */
export function AboutSection() {
  return (
    <section id="about" className="relative overflow-clip border-t border-gw-line py-[clamp(4rem,8vw,7rem)] [&::before]:pointer-events-none [&::before]:absolute [&::before]:top-[-20%] [&::before]:bottom-auto [&::before]:left-1/2 [&::before]:h-[28rem] [&::before]:w-[min(70rem,110%)] [&::before]:-translate-x-1/2 [&::before]:bg-[radial-gradient(ellipse_at_50%_0%,rgb(255_6_6/0.06),transparent_65%)] [&::before]:content-['']" aria-labelledby="gw-about-title">
      <div className="gw-container">
        <p className="flex items-center gap-[0.7rem] m-0 mb-[clamp(1.5rem,3vw,2.25rem)] font-label text-[0.6rem] font-medium tracking-[0.23em] leading-[1.4] uppercase text-gw-dim [&::before]:h-[6px] [&::before]:w-[6px] [&::before]:flex-none [&::before]:rotate-45 [&::before]:bg-[var(--accent,var(--color-gw-accent))] [&::before]:shadow-[0_0_14px_color-mix(in_srgb,var(--accent,var(--color-gw-accent))_70%,transparent)] [&::before]:content-['']">{SITE.about.kicker}</p>

        <div className="relative grid items-center gap-[clamp(1.75rem,4vw,3.5rem)] min-[900px]:grid-cols-[minmax(0,0.36fr)_minmax(0,1fr)] min-[900px]:gap-[clamp(2.5rem,6vw,5rem)]">
          <figure className="relative m-0 max-w-[22rem] overflow-hidden border border-gw-line bg-gw-void-2 [&::after]:pointer-events-none [&::after]:absolute [&::after]:inset-0 [&::after]:bg-[linear-gradient(180deg,transparent_62%,rgb(7_6_10/0.5))] [&::after]:content-['']">
            <Image
              src="/personal.jpeg"
              alt={SITE.about.signature}
              width={960}
              height={1280}
              sizes="(min-width: 900px) 34vw, 70vw"
              className="block h-auto w-full"
            />
          </figure>

          <div className="flex flex-col gap-[clamp(1.35rem,2.5vw,2rem)] border-l border-gw-line pl-[clamp(0.5rem,2vw,1.75rem)]">
            <h2 id="gw-about-title" className="m-0 w-full text-right font-logo text-[clamp(2.6rem,6vw,5.2rem)] leading-[0.86] font-bold tracking-[-0.02em] text-gw-bone [text-shadow:0_0_42px_rgb(255_255_255/0.12)] [&::after]:mt-[clamp(1rem,2.2vw,1.6rem)] [&::after]:block [&::after]:h-px [&::after]:w-full [&::after]:bg-[linear-gradient(90deg,transparent,var(--color-gw-line)_18%,var(--color-gw-line))] [&::after]:content-['']">
              {SITE.about.signature}
            </h2>
            <p className="m-0 ml-auto max-w-[55ch] text-right font-body text-[clamp(0.98rem,1.15vw,1.08rem)] leading-[1.72] text-gw-dim text-pretty">{SITE.about.quote}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutSection;
