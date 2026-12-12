import { MeyEye, MeyIcon, MeyMap } from "@meymatrix/ui";
import { BASEMAP, FESTIVAL, MAPS_URL } from "@/lib/festival";

/**
 * Where the festival is, and nothing more. The basemap is a committed,
 * non-interactive street window centred on the stadium, so the eye sits at
 * the frame centre and marks the venue. No zones and no pins yet: the grounds
 * get their own plan once the site is walked.
 */
export default function GroundsMap() {
  return (
    <div className="grid gap-[0.8rem]">
      <div className="relative overflow-hidden border-[3px] border-av-ink bg-[var(--mey-surface)] shadow-[6px_6px_0_var(--color-av-ink)]">
        <MeyMap
          element="sun"
          basemap={BASEMAP}
          fit="venue"
          interactive={false}
          aspect={2}
          label="Bellville Athletics Stadium and the streets around it"
          className="[&_.mey-map]:border-0 [&_.mey-map]:shadow-none"
        />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="grid aspect-square w-[clamp(66px,9vw,92px)] place-items-center rounded-full border-[3px] border-av-ink bg-av-paper shadow-[0_0_0_6px_rgb(250_248_246/0.7)]">
            <MeyEye element="sun" size={44} />
          </span>
        </span>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-[1.4rem] gap-y-[0.6rem]">
        <p className="m-0 font-heading text-[0.78rem] font-bold tracking-[0.1em] text-av-ink-soft uppercase">
          {FESTIVAL.venue.label} · {FESTIVAL.venue.address}
        </p>
        <a className="av-link" href={MAPS_URL} target="_blank" rel="noreferrer noopener">
          Open in maps{" "}
          <MeyIcon name="chevronRight" size={14} aria-hidden="true" style={{ transform: "rotate(-45deg)" }} />
        </a>
      </div>
    </div>
  );
}
