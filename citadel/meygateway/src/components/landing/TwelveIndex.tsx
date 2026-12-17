import { MeyGlyph, MeyWordmark } from "@meymatrix/ui";
import { ENTERPRISES, enterpriseAccent } from "@/lib/enterprises";

/**
 * The twelve-name index band — a table of contents for the body.
 * `basePath` prefixes the enterprise anchors ("/twelve" from other
 * pages; "" when the bands are on the same page).
 */
export function TwelveIndex({ basePath = "" }: { basePath?: string }) {
  return (
    <section id="the-twelve" className="relative border-t border-gw-line pb-0" aria-labelledby="gw-index-title">
      <div className="gw-container">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 px-0 py-[clamp(2.5rem,5vw,4rem)_clamp(1.5rem,3vw,2.25rem)]">
          <div>
            <p className="gw-kicker">The Twelve</p>
            <h2 id="gw-index-title" className="mt-[0.8rem] font-heading text-[clamp(1.85rem,3.6vw,3.1rem)] leading-[0.98] font-bold tracking-[-0.018em] [&_em]:font-normal [&_em]:not-italic [&_em]:text-[var(--accent-ink,var(--color-gw-accent-2))]">
              One body. <em>Twelve eyes.</em>
            </h2>
          </div>
          <p className="m-0 font-label text-[0.56rem] tracking-[0.2em] uppercase text-gw-faint">
            Every eye is a door. Jump to an enterprise <span aria-hidden="true">↓</span>
          </p>
        </div>

        <ol className="m-0 grid list-none grid-cols-[repeat(2,minmax(0,1fr))] border-l border-gw-line p-0 min-[760px]:grid-cols-[repeat(3,minmax(0,1fr))] min-[1040px]:grid-cols-[repeat(4,minmax(0,1fr))] max-sm:grid-cols-[minmax(0,1fr)]">
          {ENTERPRISES.map((enterprise, index) => (
            <li key={enterprise.element} className="border-r border-b border-gw-line">
              <a
                href={`${basePath}#${enterprise.element}`}
                className="group flex min-h-[5.4rem] items-center gap-[0.85rem] px-[0.9rem] py-[0.95rem] no-underline transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]"
                aria-label={`${enterprise.name} — ${enterprise.layer}`}
                style={{ ["--accent" as string]: enterpriseAccent(enterprise) }}
              >
                <span className="w-5 flex-none text-accent opacity-90 transition-transform duration-150 group-hover:scale-[1.12]" aria-hidden="true">
                  <MeyGlyph element={enterprise.element} fluid />
                </span>
                <span className="flex min-w-0 flex-col gap-[0.18rem]">
                  <span className="font-label text-[0.49rem] tracking-[0.16em] text-gw-faint">
                    {String(index + 1).padStart(2, "0")} / 12
                  </span>
                  <span className="block text-base leading-none [&_.mey-wordmark]:leading-none">
                    <MeyWordmark element={enterprise.element} name={enterprise.suffix} />
                  </span>
                  <span className="font-label text-[0.48rem] tracking-[0.17em] uppercase text-gw-dim">{enterprise.layer}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default TwelveIndex;
