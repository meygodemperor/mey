/**
 * Dev manifest detail — vertical path of milestone chapters, all expanded.
 * Pointer-drag reorders chapters (touch + mouse, no deps); accessible
 * Move up/down buttons do the same. Inline name/why editing.
 */
"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MeyActionButton,
  MeyEye,
  MeyEyePicker,
  MeyEyeTag,
  MeyFABSection,
  MeyInput,
  MeySkeletonText,
  MeyTextarea,
} from "@meymatrix/ui";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import {
  addDevMilestone,
  declareDevManifest,
  deleteDevManifest,
  manifestProgress,
  manifestStepsLeft,
  manifestWorkedToday,
  MEY_DEV_MANIFEST_EYES,
  reorderDevMilestones,
  undeclareDevManifest,
  updateDevManifestBasics,
  useMeyDevManifest,
  type MeyGatewayElement,
} from "@/lib/dev/manifest";
import ManifestMilestoneChapter from "./ManifestMilestoneChapter";
import ManifestRevealDialog from "./ManifestRevealDialog";

export default function ManifestDetailStage({ id }: { id: string }) {
  const router = useRouter();
  const row = useMeyDevManifest(id);
  const [revealId, setRevealId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [editingWhy, setEditingWhy] = useState(false);
  const [whyDraft, setWhyDraft] = useState("");
  const [editingEye, setEditingEye] = useState(false);
  const [addingError, setAddingError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const dragFrom = useRef<number | null>(null);

  const move = useCallback(
    (index: number, direction: -1 | 1) => {
      if (!row) return;
      const next = [...row.milestones];
      const target = index + direction;
      if (target < 0 || target >= next.length) return;
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      try {
        reorderDevMilestones(id, next.map((m) => m.id));
      } catch (err) {
        setAddingError(err instanceof Error ? err.message : "Could not reorder — try again.");
      }
    },
    [id, row],
  );

  if (row === undefined) {
    return (
      <section className="av-section-tight">
        <div className="av-container grid gap-4" aria-label="Opening manifestation">
          <MeySkeletonText element="sun" lines={5} />
        </div>
      </section>
    );
  }

  if (row === null) {
    return (
      <section className="av-section-tight">
        <div className="av-container grid gap-4">
          <p className="av-body">This manifestation is gone — deleted or never forged.</p>
          <div>
            <MeyActionButton element="sun" color="water" icon="pencil" label="Back to bench" text="Back to bench" href="/dev/manifest" />
          </div>
        </div>
      </section>
    );
  }

  const { declared, total } = manifestProgress(row);
  const stepsLeft = manifestStepsLeft(row);
  const workedToday = manifestWorkedToday(row);

  function commitName() {
    if (nameDraft.trim()) updateDevManifestBasics(id, { name: nameDraft });
    setEditingName(false);
  }

  function commitWhy() {
    updateDevManifestBasics(id, { why: whyDraft });
    setEditingWhy(false);
  }

  function commitEye(eye: MeyGatewayElement) {
    updateDevManifestBasics(id, { eye });
    setEditingEye(false);
  }

  function addMilestone(mystery: boolean) {
    setAddingError(null);
    try {
      addDevMilestone(id, mystery ? { mystery: true } : { name: "New milestone" });
    } catch (err) {
      setAddingError(err instanceof Error ? err.message : "Could not add — try again.");
    }
  }

  function onPointerDownChapter(e: React.PointerEvent, index: number) {
    if (!row) return;
    dragFrom.current = index;
    setDragId(row.milestones[index]?.id ?? null);
  }

  function onPointerEnterChapter(index: number) {
    if (!row) return;
    if (dragFrom.current === null) return;
    const targetId = row.milestones[index]?.id ?? null;
    if (targetId && targetId !== row.milestones[dragFrom.current]?.id) setDropId(targetId);
  }

  function onPointerUpChapter() {
    if (!row) return;
    if (dragFrom.current === null) return;
    const from = dragFrom.current;
    const toIndex = row.milestones.findIndex((m) => m.id === dropId);
    dragFrom.current = null;
    setDragId(null);
    setDropId(null);
    if (toIndex === -1 || toIndex === from) return;
    const next = [...row.milestones];
    const [moved] = next.splice(from, 1);
    next.splice(toIndex, 0, moved);
    try {
      reorderDevMilestones(id, next.map((m) => m.id));
    } catch (err) {
      setAddingError(err instanceof Error ? err.message : "Could not reorder — try again.");
    }
  }

  return (
    <>
      <section className="av-section-tight">
        <div className="av-container grid gap-6">
          {row.status === "complete" && (
            <div className="grid gap-2 rounded-lg border border-av-line p-4 text-center">
              <p className="av-kicker-tight m-0">Manifested{row.declaredDay ? ` ${row.declaredDay}` : ""}</p>
              <div className="flex justify-center">
                <MeyActionButton
                  element="sun"
                  color="cross"
                  icon="x"
                  label="Reopen manifestation"
                  text="Reopen"
                  onClick={() => undeclareDevManifest(id)}
                />
              </div>
            </div>
          )}

          <div className="grid gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <MeyEye element={row.eye} size={33} emblem label={row.eye} className="shrink-0" />
              {editingName ? (
                <MeyInput
                  element="sun"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={commitName}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitName();
                    }
                    if (e.key === "Escape") setEditingName(false);
                  }}
                  aria-label="Manifestation name"
                  autoFocus
                  className="min-w-0 flex-1"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(row.name);
                    setEditingName(true);
                  }}
                  aria-label="Edit manifestation name"
                  className="font-heading m-0 min-w-0 flex-1 cursor-text truncate bg-transparent p-0 text-left text-2xl leading-tight font-bold"
                >
                  {row.name}
                </button>
              )}
              {workedToday && (
                <MeyEyeTag element="sun" variant="solid" size="sm" className="shrink-0">
                  worked today
                </MeyEyeTag>
              )}
              <MeyActionButton
                element="sun"
                icon="pencil"
                label={editingEye ? "Close eye picker" : "Change eye marker"}
                onClick={() => setEditingEye((v) => !v)}
                className="shrink-0"
              />
            </div>

            {editingEye && (
              <MeyEyePicker
                element="sun"
                single
                eyes={MEY_DEV_MANIFEST_EYES}
                value={[row.eye]}
                onValueChange={(next) => {
                  if (next[0]) commitEye(next[0]);
                }}
                labels={GATEWAY_TAGS}
                label="Manifestation eye"
                size={22}
              />
            )}

            {editingWhy ? (
              <MeyTextarea
                element="sun"
                value={whyDraft}
                onChange={(e) => setWhyDraft(e.target.value)}
                onBlur={commitWhy}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setEditingWhy(false);
                }}
                rows={2}
                aria-label="Why this wants to exist"
                autoFocus
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  setWhyDraft(row.why);
                  setEditingWhy(true);
                }}
                aria-label="Edit why-hunch"
                className="av-body m-0 cursor-text bg-transparent p-0 text-left opacity-80"
              >
                {row.why || "Add the why-hunch — why does this want to exist?"}
              </button>
            )}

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
                  className={
                    milestone.declared
                      ? "h-2.5 flex-1 rounded-full bg-av-accent"
                      : milestone.mystery
                        ? "h-2.5 flex-1 rounded-full border border-dashed border-av-ink/40 bg-av-ink/10"
                        : "h-2.5 flex-1 rounded-full bg-av-ink/15"
                  }
                />
              ))}
            </div>
            <p className="av-fineprint m-0 opacity-70">
              {declared}/{total} milestones · {stepsLeft} {stepsLeft === 1 ? "step" : "steps"} in view
            </p>
          </div>

          <div className="grid gap-4 border-l-2 border-av-line pl-4">
            {row.milestones.map((milestone, index) => (
              <div key={milestone.id} onPointerEnter={() => onPointerEnterChapter(index)} onPointerUp={onPointerUpChapter}>
                <ManifestMilestoneChapter
                  manifestId={id}
                  milestone={milestone}
                  index={index}
                  onReveal={() => setRevealId(milestone.id)}
                  onMove={(direction) => move(index, direction)}
                  dragHandleProps={{
                    onPointerDown: (e: React.PointerEvent) => onPointerDownChapter(e, index),
                  }}
                  dragging={dragId === milestone.id}
                  dropTarget={dropId === milestone.id}
                />
              </div>
            ))}
            {row.milestones.length === 0 && (
              <p className="av-body">No milestones yet — add the first rough chapter below.</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <MeyActionButton element="sun" color="water" icon="plus" label="Add milestone" text="Add milestone" onClick={() => addMilestone(false)} />
            <MeyActionButton element="sun" color="water" icon="plus" label="Add mystery milestone" text="Add mystery" onClick={() => addMilestone(true)} />
            <MeyActionButton
              element="sun"
              color="cross"
              icon="x"
              label={`Delete ${row.name}`}
              text="Delete"
              onClick={() => {
                if (window.confirm(`Delete "${row.name}" and its whole path?`)) {
                  deleteDevManifest(id);
                  router.push("/dev/manifest");
                }
              }}
            />
          </div>
          {addingError && (
            <p className="m-0 text-sm font-bold" role="alert">
              {addingError}
            </p>
          )}
        </div>
      </section>

      <ManifestRevealDialog
        open={revealId !== null}
        manifestId={id}
        milestoneId={revealId}
        onClose={() => setRevealId(null)}
      />

      <MeyFABSection
        element="sun"
        items={
          row.status === "complete"
            ? [{ id: "back", label: "Back to bench", icon: "x", color: "cross", onClick: () => router.push("/dev/manifest") }]
            : [
                { id: "manifested", label: "Declare manifested", icon: "check", color: "air", onClick: () => declareDevManifest(id) },
                { id: "back", label: "Back to bench", icon: "x", color: "cross", onClick: () => router.push("/dev/manifest") },
              ]
        }
      />
    </>
  );
}
