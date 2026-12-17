import { MeyGlyph, MeyWordmark } from "@meymatrix/ui";
import { ENTERPRISES, enterpriseAccent } from "@/lib/enterprises";
import { SITE } from "@/lib/site";
import { FoundingButton } from "./FoundingButton";

/** Closing frieze + the pitch-deck switch. */
export function GatewayFooter() {
  return (
    <footer className="relative border-t border-gw-line px-0 pt-[clamp(3.5rem,7vw,5.5rem)] pb-8" aria-labelledby="gw-footer-title">
      <div className="gw-container">
        <div className="grid gap-8 min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,0.55fr)] min-[900px]:items-end">
          <div>
            <p className="gw-kicker">{SITE.footer.kicker}</p>
            <h2 id="gw-footer-title" className="mt-[0.9rem] font-heading text-[clamp(3rem,9vw,7.6rem)] leading-[0.82] font-bold tracking-[-0.035em] uppercase [&_span]:text-gw-accent [&_span]:[text-shadow:0_0_60px_rgb(145_70_239/0.34)]">
              {SITE.footer.titleLead}
              <br />
              <span>{SITE.footer.titleMark}</span>
            </h2>
          </div>

          <div className="flex flex-col items-start gap-[0.85rem]">
            <a href="/twelve" className="inline-flex items-center gap-[0.55rem] font-label text-[0.62rem] tracking-[0.16em] uppercase text-gw-dim no-underline transition-colors duration-150 hover:text-gw-bone">
              {SITE.footer.fund} <span aria-hidden="true">→</span>
            </a>
            <a href="/store" className="inline-flex items-center gap-[0.55rem] font-label text-[0.62rem] tracking-[0.16em] uppercase text-gw-dim no-underline transition-colors duration-150 hover:text-gw-bone">
              App Store <span aria-hidden="true">→</span>
            </a>
            <a href="/community" className="inline-flex items-center gap-[0.55rem] font-label text-[0.62rem] tracking-[0.16em] uppercase text-gw-dim no-underline transition-colors duration-150 hover:text-gw-bone">
              Community <span aria-hidden="true">→</span>
            </a>
            <FoundingButton
              label={SITE.community.discord.label}
              note={SITE.community.discord.note}
              href={SITE.discordUrl}
              size="sm"
              variant="default"
              buttonClassName="border-gw-accent bg-gw-accent text-white hover:border-[#a35cff] hover:bg-[#a35cff]"
            />
            <a href={SITE.redditUrl} className="inline-flex items-center gap-[0.55rem] font-label text-[0.62rem] tracking-[0.16em] uppercase text-gw-dim no-underline transition-colors duration-150 hover:text-gw-bone">
              r/MeyGateway <span aria-hidden="true">↗</span>
            </a>
            <a href="/deck" className="inline-flex items-center gap-[0.55rem] font-label text-[0.62rem] tracking-[0.16em] uppercase text-gw-dim no-underline transition-colors duration-150 hover:text-gw-bone">
              {SITE.footer.deck} <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        <nav aria-label="The twelve" className="my-[clamp(2.5rem,5vw,3.75rem)_0] flex flex-wrap gap-x-4 gap-y-[0.65rem] border-y border-gw-line py-[1.1rem]">
          {ENTERPRISES.map((enterprise) => (
            <a
              key={enterprise.element}
              href={`/twelve#${enterprise.element}`}
              aria-label={`${enterprise.name} — ${enterprise.layer}`}
              className="block w-[21px] text-gw-dim opacity-75 transition-[color,opacity,transform] duration-150 hover:-translate-y-0.5 hover:text-accent hover:opacity-100"
              style={{ ["--accent" as string]: enterpriseAccent(enterprise) }}
            >
              <MeyGlyph element={enterprise.element} fluid />
            </a>
          ))}
        </nav>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-[0.68rem] text-gw-faint">
          <div className="flex flex-wrap items-baseline gap-x-[0.9rem] gap-y-2">
            <MeyWordmark element="way" className="text-[0.9rem]" />
            <span className="font-label text-[0.54rem] tracking-[0.16em] uppercase">meygateway.meyempire.com</span>
          </div>
          <p>© 2026 MeyGateway · Twelve enterprises</p>
        </div>

        <p className="mt-[1.4rem] max-w-[70ch] text-[0.62rem] leading-[1.65] text-gw-faint">{SITE.footer.note}</p>
      </div>
    </footer>
  );
}

export default GatewayFooter;
