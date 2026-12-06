/**
 * Dev manifest card — one manifestation. Clicking anywhere but a button
 * opens the detail. Mirrors the quest card pattern without scores.
 */
"use client";

import { MeyCard, MeyEye, MeyEyeTag } from "@meymatrix/ui";
import { useRouter } from "next/navigation";
import {
  lastWorkedLabel,
  manifestIsActive,
  manifestNextStep,
  manifestProgress,
  manifestStepsLeft,
  manifestWorkedToday,
  type MeyManifestRow,
} from "@/lib/dev/manifest";

function RelativeDay({ row }: { row: MeyManifestRow }) {
  return <span className="av-fineprint m-0 opacity-70">{lastWorkedLabel(row)}</span>;
}

export default function ManifestCard({ row }: { row: MeyManifestRow }) {
  const router = useRouter();
  const { declared, total } = manifestProgress(row);
  const stepsLeft = manifestStepsLeft(row);
  const next = manifestNextStep(row);
  const workedToday = manifestWorkedToday(row);
  const stale = row.status === "active" && !manifestIsActive(row);

  return (
    <MeyCard
      element="sun"
      interactive
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("button")) return;
        router.push(`/dev/manifest/${row.id}`);
      }}
      className="w-full cursor-pointer text-left"
      data-dev-manifest-card
      data-dev-manifest-id={row.id}
    >
      <div className="grid min-w-0 gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <MeyEye element={row.eye} size={22} emblem label={row.eye} className="shrink-0" />
          <h3 className="font-heading min-w-0 flex-1 truncate text-xl leading-tight font-bold">
            {row.name}
          </h3>
          {workedToday && (
            <MeyEyeTag element="sun" variant="solid" size="sm" className="shrink-0">
              worked today
            </MeyEyeTag>
          )}
          {stale && (
            <MeyEyeTag element="sun" variant="outline" size="sm" className="shrink-0">
              resting
            </MeyEyeTag>
          )}
          {row.status === "complete" && (
            <MeyEyeTag element="sun" variant="accent" size="sm" className="shrink-0">
              Manifested
            </MeyEyeTag>
          )}
        </div>

        <div
          role="progressbar"
          aria-valuenow={declared}
          aria-valuemin={0}
          aria-valuemax={Math.max(total, 1)}
          aria-label={`${declared} of ${total} milestones manifested`}
          className="flex w-full gap-1"
        >
          {row.milestones.map((milestone) => (
            <span
              key={milestone.id}
              aria-hidden="true"
              title={milestone.mystery ? "Mystery" : milestone.name || "Untitled"}
              className={
                milestone.declared
                  ? "h-2.5 flex-1 rounded-full bg-av-accent"
                  : milestone.mystery
                    ? "h-2.5 flex-1 rounded-full border border-dashed border-av-ink/40 bg-av-ink/10"
                    : "h-2.5 flex-1 rounded-full bg-av-ink/15"
              }
            />
          ))}
          {total === 0 && <span aria-hidden="true" className="h-2.5 w-full rounded-full bg-av-ink/15" />}
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="av-fineprint m-0">
            {declared}/{total} milestones · {stepsLeft} {stepsLeft === 1 ? "step" : "steps"} in view
          </span>
          <RelativeDay row={row} />
        </div>

        {row.status === "complete" ? (
          <p className="av-body m-0 truncate opacity-70">
            Manifested{row.declaredDay ? ` ${row.declaredDay}` : ""}
          </p>
        ) : next ? (
          <p className="av-body m-0 truncate">
            <span className="opacity-60">Next: </span>
            {next}
          </p>
        ) : (
          <p className="av-body m-0 truncate opacity-60">
            {total === 0 ? "No milestones yet — open the bench to add some." : "No open steps — add the next ones on the bench."}
          </p>
        )}
      </div>
    </MeyCard>
  );
}
