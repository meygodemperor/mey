/**
 * Log one run in two locked phases: declare the call, freeze it, then
 * record what came out. Chips, not paragraphs.
 */
"use client";

import { useEffect, useState } from "react";
import { MeyActionButton, MeyDialog, MeyInput, MeySelect, MeyTextarea } from "@meymatrix/ui";
import GameIcon from "./GameIcon";
import {
  logRun,
  MEY_LIKELIHOODS,
  MEY_LIKELIHOOD_LABEL,
  MEY_OUTCOME_KIND_LABEL,
  nodesOfKind,
  type MeyElementNode,
  type MeyLikelihood,
  type MeyManifestingNode,
} from "@/lib/dev/manifesting";

interface FrozenCall {
  outcomeId: string;
  likelihood: MeyLikelihood;
}

export default function RunDialog({
  open,
  manifesting,
  nodes,
  onClose,
}: {
  open: boolean;
  manifesting: MeyManifestingNode;
  nodes: MeyElementNode[];
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<"call" | "drop">("call");
  const [draft, setDraft] = useState<FrozenCall[]>([]);
  const [frozen, setFrozen] = useState<FrozenCall[]>([]);
  const [yielded, setYielded] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [observation, setObservation] = useState("");
  const [surprise, setSurprise] = useState("");
  const [deviations, setDeviations] = useState("");
  const [affordableLoss, setAffordableLoss] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) return;
    setPhase("call");
    setDraft([]);
    setFrozen([]);
    setYielded([]);
    setConditions([]);
    setObservation("");
    setSurprise("");
    setDeviations("");
    setAffordableLoss("");
    setError(null);
  }, [open ]);

  const outcomes = manifesting.outcomeIds
    .map((id) => nodes.find((node) => node.id === id))
    .filter((node) => node?.kind === "outcome");
  const manifestingConditions = manifesting.conditionIds
    .map((id) => nodes.find((node) => node.id === id))
    .filter((node) => node?.kind === "condition");
  const otherConditions = nodesOfKind(nodes, "condition").filter(
    (condition) => !manifesting.conditionIds.includes(condition.id),
  );

  function freeze() {
    if (draft.length === 0) {
      setError("Call at least one craft — even 'something else' counts.");
      return;
    }
    setError(null);
    setFrozen(draft);
    setPhase("drop");
  }

  function save() {
    try {
      logRun({
        manifestingId: manifesting.id,
        predictions: frozen,
        yieldedOutcomeIds: yielded,
        conditions,
        observation,
        surprise,
        deviations,
        affordableLoss,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log the run — try again.");
    }
  }

  return (
    <MeyDialog
      element="sun"
      open={open}
      onClose={onClose}
      label="Log a run"
      size="md"
      style={{
        border: "2px solid var(--foreground, #1a0b0b)",
        borderRadius: 8,
        boxShadow: "5px 5px 0 var(--foreground, #1a0b0b)",
      }}
    >
      <div className="grid gap-3 text-left select-text">
        {phase === "call" ? (
          <>
            {outcomes.map((outcome) => {
              const row = draft.find((item) => item.outcomeId === outcome?.id);
              if (outcome?.kind !== "outcome") return null;
              return (
                <div key={outcome.id} className="grid gap-2 rounded-lg border border-av-line p-2">
                  <label className="flex cursor-pointer items-center gap-2 py-1 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(row)}
                      onChange={(event) =>
                        setDraft((prev) =>
                          event.target.checked
                            ? [...prev, { outcomeId: outcome.id, likelihood: "likely" }]
                            : prev.filter((item) => item.outcomeId !== outcome.id),
                        )
                      }
                    />
                    <span className="min-w-0 flex-1">
                      {outcome.name}{" "}
                      <span className="opacity-60">({MEY_OUTCOME_KIND_LABEL[outcome.outcomeKind]})</span>
                    </span>
                  </label>
                  {row && (
                    <MeySelect
                      element="sun"
                      value={row.likelihood}
                      onChange={(event) =>
                        setDraft((prev) =>
                          prev.map((item) =>
                            item.outcomeId === outcome.id
                              ? { ...item, likelihood: event.target.value as MeyLikelihood }
                              : item,
                          ),
                        )
                      }
                      aria-label={`Likelihood for ${outcome.name}`}
                    >
                      {MEY_LIKELIHOODS.map((likelihood) => (
                        <option key={likelihood} value={likelihood}>
                          {MEY_LIKELIHOOD_LABEL[likelihood]}
                        </option>
                      ))}
                    </MeySelect>
                  )}
                </div>
              );
            })}
            {error && <p className="av-body m-0" role="alert">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <MeyActionButton element="sun" color="air" icon="check" label="Freeze call" text="Freeze" onClick={freeze} />
              <MeyActionButton element="sun" icon="x" label="Cancel" text="Cancel" onClick={onClose} />
            </div>
          </>
        ) : (
          <>
            <div className="flex min-w-0 flex-wrap gap-1.5">
              <span className="inline-flex items-center rounded-full border border-av-line px-1.5 py-0.5 opacity-70" title="frozen">
                <GameIcon name="lock" size={11} />
              </span>
              {frozen.map((row) => (
                <span key={row.outcomeId} className="rounded-full border border-av-line px-2 py-0.5 text-xs">
                  {nodes.find((node) => node.id === row.outcomeId)?.name ?? "missing"} · {MEY_LIKELIHOOD_LABEL[row.likelihood]}
                </span>
              ))}
            </div>

            <div className="grid gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-bold opacity-60">
                <GameIcon name="check" size={11} /> crafted
              </span>
              <div className="flex min-w-0 flex-wrap gap-1.5">
                {outcomes.map((outcome) =>
                  outcome?.kind === "outcome" ? (
                    <label key={outcome.id} className="flex cursor-pointer items-center gap-1.5 rounded-full bg-av-ink/10 px-2 py-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={yielded.includes(outcome.id)}
                        onChange={(event) =>
                          setYielded((prev) =>
                            event.target.checked ? [...prev, outcome.id] : prev.filter((id) => id !== outcome.id),
                          )
                        }
                      />
                      {outcome.name}
                    </label>
                  ) : null,
                )}
              </div>
            </div>

            {manifestingConditions.length + otherConditions.length > 0 && (
              <div className="grid gap-1.5">
                <span className="text-xs font-bold opacity-60">field</span>
                <div className="flex min-w-0 flex-wrap gap-1.5">
                  {[...manifestingConditions, ...otherConditions].map((condition) => (
                    <label key={condition.id} className="flex cursor-pointer items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={conditions.includes(condition.id)}
                        onChange={(event) =>
                          setConditions((prev) =>
                            event.target.checked ? [...prev, condition.id] : prev.filter((id) => id !== condition.id),
                          )
                        }
                      />
                      {condition.name}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <MeyTextarea
              value={observation}
              onChange={(event) => setObservation(event.target.value)}
              rows={2}
              placeholder="Noticed…"
              aria-label="Observation"
            />
            <div className="flex flex-wrap gap-2">
              <MeyInput
                value={surprise}
                onChange={(event) => setSurprise(event.target.value)}
                placeholder="surprise…"
                aria-label="Surprise"
                className="min-w-0 flex-1"
              />
              <MeyInput
                value={deviations}
                onChange={(event) => setDeviations(event.target.value)}
                placeholder="Deviated…"
                aria-label="Deviations"
                className="min-w-0 flex-1"
              />
            </div>

            {error && <p className="av-body m-0" role="alert">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <MeyActionButton element="sun" color="air" icon="check" label="Log run" text="Log run" onClick={save} />
              <MeyActionButton element="sun" icon="x" label="Cancel" text="Cancel" onClick={onClose} />
            </div>
          </>
        )}
      </div>
    </MeyDialog>
  );
}
