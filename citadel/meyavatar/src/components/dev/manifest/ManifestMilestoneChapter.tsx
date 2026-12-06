/**
 * Dev manifest milestone chapter — declared / named / mystery states.
 * Steps live inline; declared chapters lock their steps.
 */
"use client";

import { useState, type CSSProperties } from "react";
import { MeyActionButton, MeyCard, MeyInput } from "@meymatrix/ui";
import {
  addDevStep,
  declareDevMilestone,
  removeDevMilestone,
  renameDevMilestone,
  undeclareDevMilestone,
  type MeyManifestMilestone,
} from "@/lib/dev/manifest";
import ManifestStepRow from "./ManifestStepRow";

export default function ManifestMilestoneChapter({
  manifestId,
  milestone,
  index,
  onReveal,
  onMove,
  dragHandleProps,
  dragging,
  dropTarget,
}: {
  manifestId: string;
  milestone: MeyManifestMilestone;
  index: number;
  onReveal: () => void;
  onMove: (direction: -1 | 1) => void;
  dragHandleProps: Record<string, unknown>;
  dragging: boolean;
  dropTarget: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(milestone.name);

  function run(fn: () => void) {
    if (busy) return;
    setBusy(true);
    try {
      fn();
    } finally {
      setBusy(false);
    }
  }

  function commitName() {
    if (!nameDraft.trim()) {
      setNameDraft(milestone.name);
      setEditingName(false);
      return;
    }
    run(() => renameDevMilestone(manifestId, milestone.id, nameDraft));
    setEditingName(false);
  }

  function addStep() {
    if (!draft.trim()) return;
    run(() => addDevStep(manifestId, milestone.id, draft));
    setDraft("");
  }

  if (milestone.mystery) {
    return (
      <MeyCard element="sun" className="min-w-0 border-dashed" data-mystery>
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onReveal}
            aria-label={`Reveal mystery milestone ${index + 1}`}
            className="min-w-0 flex-1 cursor-pointer truncate bg-transparent p-0 text-left"
          >
            <span className="font-heading text-lg font-bold opacity-60">??? — Not yet known, tap to name it</span>
          </button>
          <MeyActionButton
            element="sun"
            color="cross"
            icon="x"
            label={`Remove mystery milestone ${index + 1}`}
            disabled={busy}
            onClick={() => {
              if (window.confirm("Remove this mystery placeholder?")) run(() => removeDevMilestone(manifestId, milestone.id));
            }}
            className="shrink-0"
          />
        </div>
      </MeyCard>
    );
  }

  return (
    <MeyCard
      element="sun"
      className="min-w-0"
      style={{ "--card-pad": "0.9rem", opacity: dragging ? 0.55 : undefined } as CSSProperties}
      data-milestone={milestone.id}
      data-drop-target={dropTarget}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          {...dragHandleProps}
          role="button"
          tabIndex={0}
          aria-label={`Drag milestone ${index + 1} to reorder`}
          title="Drag to reorder"
          className="shrink-0 cursor-grab touch-none px-1 opacity-40 select-none"
        >
          ⠿
        </span>
        <span
          aria-hidden="true"
          className={
            milestone.declared
              ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-av-accent text-sm font-bold"
              : "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-av-ink/10 text-sm font-bold"
          }
        >
          {index + 1}
        </span>
        {editingName && !milestone.declared ? (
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
              if (e.key === "Escape") {
                setNameDraft(milestone.name);
                setEditingName(false);
              }
            }}
            aria-label={`Milestone ${index + 1} name`}
            autoFocus
            className="min-w-0 flex-1"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              if (milestone.declared) return;
              setNameDraft(milestone.name);
              setEditingName(true);
            }}
            aria-label={milestone.declared ? `Milestone ${index + 1}: ${milestone.name}` : `Edit milestone ${index + 1} name`}
            className={
              milestone.declared
                ? "m-0 min-w-0 flex-1 truncate text-left font-bold"
                : "m-0 min-w-0 flex-1 truncate cursor-text text-left font-bold"
            }
          >
            <span className={milestone.declared ? "line-through opacity-60" : ""}>{milestone.name || "Untitled"}</span>
          </button>
        )}
        {milestone.declared ? (
          <MeyActionButton
            element="sun"
            color="cross"
            icon="x"
            label={`Reopen ${milestone.name}`}
            text="Reopen"
            disabled={busy}
            onClick={() => run(() => undeclareDevMilestone(manifestId, milestone.id))}
            className="shrink-0"
          />
        ) : (
          <MeyActionButton
            element="sun"
            color="air"
            icon="check"
            label={`Declare ${milestone.name} manifested`}
            text="Declare"
            disabled={busy}
            onClick={() => run(() => declareDevMilestone(manifestId, milestone.id))}
            className="shrink-0"
          />
        )}
      </div>

      <div className="mt-3 grid gap-2">
        {milestone.steps.map((step) => (
          <ManifestStepRow
            key={step.id}
            manifestId={manifestId}
            milestoneId={milestone.id}
            step={step}
            locked={milestone.declared}
          />
        ))}
      </div>

      {!milestone.declared && (
        <div className="mt-3 flex items-center gap-2">
          <MeyInput
            element="sun"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addStep();
              }
            }}
            placeholder="Next small step…"
            aria-label={`Add step to milestone ${index + 1}`}
            className="min-w-0 flex-1"
          />
          <MeyActionButton element="sun" color="water" icon="plus" label="Add step" onClick={addStep} className="shrink-0" />
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!milestone.declared && (
          <MeyActionButton
            element="sun"
            color="cross"
            icon="x"
            label={`Remove milestone ${milestone.name}`}
            text="Remove"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Remove "${milestone.name || "Untitled"}" and its steps?`))
                run(() => removeDevMilestone(manifestId, milestone.id));
            }}
          />
        )}
        <MeyActionButton
          element="sun"
          icon="pencil"
          label={`Move milestone ${index + 1} up`}
          text="Up"
          disabled={busy}
          onClick={() => onMove(-1)}
        />
        <MeyActionButton
          element="sun"
          icon="pencil"
          label={`Move milestone ${index + 1} down`}
          text="Down"
          disabled={busy}
          onClick={() => onMove(1)}
        />
      </div>
    </MeyCard>
  );
}
