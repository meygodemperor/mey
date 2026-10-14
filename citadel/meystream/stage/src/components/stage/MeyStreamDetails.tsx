import { MeyCard, MeyTagBox } from "@meygod/core";
import { formatStreamTitle, type StreamDetails } from "@/lib/stream-state";

/**
 * MeyStreamDetails — the live title card. Renders the Crucify canon title
 * through brand lockups and tags; the full canon string stays in the DOM for
 * scrapers and the kiosk overlay.
 */
export function MeyStreamDetails({ details }: { details: StreamDetails }) {
  const canon = formatStreamTitle(details);
  return (
    <MeyCard brand="meygod" className="w-full">
      <p className="font-mono text-[10px] uppercase tracking-[0.25em] opacity-70">
        Now streaming
      </p>
      <p className="mt-2 text-lg font-bold" data-testid="stream-title">
        {details.topic}
        {details.project ? <span className="opacity-70"> · {details.project}</span> : null}
      </p>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <MeyTagBox brand="meygod" size="sm">
          L{details.labor}D{details.day}
          {details.session == null ? "" : `#${details.session}`}
        </MeyTagBox>
        <MeyTagBox brand="meygod" size="sm" color="ink">
          {details.category}
        </MeyTagBox>
      </div>
      <p className="sr-only">{canon}</p>
    </MeyCard>
  );
}
