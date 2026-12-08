/**
 * Forge a manifesting: fill resource slots, watch the bench strip preview
 * update live, then shelve it as a probe. No eye required — seating is
 * yours, whenever you want.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MeyActionButton,
  MeyEyePicker,
  MeyFABSection,
  MeyInput,
  MeySelect,
  type MeyGatewayElement,
} from "@meymatrix/ui";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import GameIcon from "./GameIcon";
import { BenchArena } from "./GameBits";
import {
  craftManifesting,
  MEY_DEV_MANIFESTING_EYES,
  MEY_INPUT_ROLES,
  MEY_LIKELIHOODS,
  MEY_LIKELIHOOD_LABEL,
  MEY_OUTCOME_KINDS,
  MEY_OUTCOME_KIND_LABEL,
  MEY_STEP_CERTAINTIES,
  nodesOfKind,
  useMeyBench,
  type MeyInputRole,
  type MeyLikelihood,
  type MeyOutcomeKind,
  type MeyStepCertainty,
} from "@/lib/dev/manifesting";

interface RowDraft {
  key: number;
  name: string;
}

interface InputDraft extends RowDraft {
  role: MeyInputRole;
}

interface StepDraft extends RowDraft {
  certainty: MeyStepCertainty;
}

interface OutcomeDraft extends RowDraft {
  outcomeKind: MeyOutcomeKind;
  likelihood: MeyLikelihood;
}

let nextKey = 1;

function key(): number {
  return nextKey++;
}

function RowInput({
  value,
  onChange,
  placeholder,
  label,
  onRemove,
  canRemove,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  onRemove: () => void;
  canRemove: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <MeyInput
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="min-w-0 flex-1"
      />
      {children}
      {canRemove && (
        <MeyActionButton element="sun" color="cross" icon="x" size="lg" label={`Remove ${label}`} onClick={onRemove} />
      )}
    </div>
  );
}

export default function ForgeBench() {
  const router = useRouter();
  const nodes = useMeyBench() ?? [];

  const [name, setName] = useState("");
  const [seated, setSeated] = useState(false);
  const [eye, setEye] = useState<MeyGatewayElement>("sun");
  const [targetMode, setTargetMode] = useState<"existing" | "new">("new");
  const [targetId, setTargetId] = useState("");
  const [targetName, setTargetName] = useState("");
  const [inputs, setInputs] = useState<InputDraft[]>([{ key: key(), name: "", role: "ingredient" }]);
  const [steps, setSteps] = useState<StepDraft[]>([{ key: key(), name: "", certainty: "known" }]);
  const [outcomes, setOutcomes] = useState<OutcomeDraft[]>([
    { key: key(), name: "", outcomeKind: "intended", likelihood: "likely" },
    { key: key(), name: "something else", outcomeKind: "surprise", likelihood: "unknown" },
  ]);
  const [conditions, setConditions] = useState<RowDraft[]>([{ key: key(), name: "" }]);
  const [unknowns, setUnknowns] = useState<RowDraft[]>([{ key: key(), name: "" }]);
  const [metaIds, setMetaIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Multi-part forge — one section at a time, reviewed before shelving.
  const STEPS = ["Target", "Resources", "Process", "Crafts", "Field", "Review"] as const;
  const [step, setStep] = useState(0);

  function next() {
    if (step === 0) {
      if (!name.trim()) {
        setError("Name the manifestation.");
        return;
      }
      if (targetMode === "existing" ? !targetId : !targetName.trim()) {
        setError("Pick a target.");
        return;
      }
    }
    if (step === 3 && cleanOutcomes.length === 0) {
      setError("Call at least one craft.");
      return;
    }
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  const targets = nodesOfKind(nodes, "target");
  const manifestings = nodesOfKind(nodes, "manifesting");

  const cleanInputs = inputs.filter((row) => row.name.trim());
  const cleanOutcomes = outcomes.filter((row) => row.name.trim());

  function save() {
    if (busy) return;
    if (!name.trim()) {
      setError("Name the manifestation.");
      return;
    }
    if (targetMode === "existing" ? !targetId : !targetName.trim()) {
      setError("Pick a target.");
      return;
    }
    if (cleanOutcomes.length === 0) {
      setError("Call at least one craft.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const manifesting = craftManifesting({
        name,
        eye: seated ? eye : null,
        target: targetMode === "existing" ? { id: targetId } : { name: targetName },
        inputs,
        steps,
        outcomes: cleanOutcomes,
        conditions,
        unknowns: unknowns.map((row) => ({ question: row.name })),
        metaIds,
      });
      router.push(`/dev/manifest/${manifesting.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not shelve the manifestation — try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <BenchArena>
      <div className="grid gap-3 text-left select-text lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <div className="grid content-start gap-3">
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Forge progress">
          {STEPS.map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(i)}
              aria-current={i === step ? "step" : undefined}
              className={
                i === step
                  ? "rounded-full bg-av-accent px-2.5 py-1 text-xs font-bold text-white"
                  : "rounded-full border border-av-line bg-card px-2.5 py-1 text-xs opacity-70"
              }
            >
              {i + 1} · {label}
            </button>
          ))}
        </div>
        {step === 0 && (
        <>
        <div className="flex flex-wrap items-center gap-2">
          <MeyInput
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Name the manifestation…"
            aria-label="Manifestation name"
            className="min-w-0 flex-1"
            element="sun"
          />
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={seated} onChange={(event) => setSeated(event.target.checked)} />
            seat it
          </label>
        </div>
        {seated && (
          <MeyEyePicker
            element="sun"
            single
            eyes={MEY_DEV_MANIFESTING_EYES}
            value={[eye]}
            onValueChange={(next) => setEye(next[0] ?? "sun")}
            labels={GATEWAY_TAGS}
            label="Seat"
            size={22}
          />
        )}
        </>
        )}

        <div className="rounded-lg border border-av-line bg-card p-2 lg:hidden">
          <p className="m-0 truncate text-sm opacity-80">
            <span className="font-bold">{cleanInputs.map((row) => row.name.trim()).join(" + ") || "?"}</span>{" "}
            <span className="font-bold">▸ {name.trim() || "…"}</span>{" "}
            <span className="opacity-70">▸ {cleanOutcomes.map((row) => row.name.trim()).join(" · ") || "?"}</span>
          </p>
        </div>

        {step === 0 && (
        <fieldset className="grid gap-2 rounded-lg border border-av-line bg-card p-2">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 font-bold">
              <GameIcon name="target" size={13} /> target
            </span>
            <label className="flex items-center gap-1.5">
              <input type="radio" name="target-mode" checked={targetMode === "new"} onChange={() => setTargetMode("new")} />
              new
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="radio"
                name="target-mode"
                checked={targetMode === "existing"}
                onChange={() => setTargetMode("existing")}
              />
              existing
            </label>
          </div>
          {targetMode === "existing" ? (
            <MeySelect element="sun" value={targetId} onChange={(event) => setTargetId(event.target.value)} aria-label="Target">
              <option value="">Choose…</option>
              {targets.map((target) => (
                <option key={target.id} value={target.id}>
                  {target.name}
                </option>
              ))}
            </MeySelect>
          ) : (
            <MeyInput
              value={targetName}
              onChange={(event) => setTargetName(event.target.value)}
              placeholder="What should come out?"
              aria-label="New target name"
              element="sun"
            />
          )}
        </fieldset>
        )}

        {step === 1 && (
        <fieldset className="grid gap-2 rounded-lg border border-av-line bg-card p-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold">
            <GameIcon name="box" size={13} /> resources · {cleanInputs.length || "?"}
          </span>
          {inputs.map((row) => (
            <RowInput
              key={row.key}
              value={row.name}
              onChange={(value) => setInputs((prev) => prev.map((item) => (item.key === row.key ? { ...item, name: value } : item)))}
              placeholder="A resource…"
              label="Resource"
              canRemove={inputs.length > 1}
              onRemove={() => setInputs((prev) => prev.filter((item) => item.key !== row.key))}
            >
              <MeySelect
                element="sun"
                value={row.role}
                onChange={(event) =>
                  setInputs((prev) =>
                    prev.map((item) => (item.key === row.key ? { ...item, role: event.target.value as MeyInputRole } : item)),
                  )
                }
                aria-label="Resource role"
              >
                {MEY_INPUT_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role === "ingredient" ? "used" : "kept"}
                  </option>
                ))}
              </MeySelect>
            </RowInput>
          ))}
          <div>
            <MeyActionButton
              element="sun"
              color="water"
              icon="plus"
              label="Add resource"
              text="+"
              onClick={() => setInputs((prev) => [...prev, { key: key(), name: "", role: "ingredient" }])}
            />
          </div>
        </fieldset>
        )}

        {step === 2 && (
        <fieldset className="grid gap-2 rounded-lg border border-av-line bg-card p-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold">
            <GameIcon name="arrow" size={13} /> process
          </span>
          {steps.map((row) => (
            <RowInput
              key={row.key}
              value={row.name}
              onChange={(value) => setSteps((prev) => prev.map((item) => (item.key === row.key ? { ...item, name: value } : item)))}
              placeholder="A process…"
              label="Process"
              canRemove={steps.length > 1}
              onRemove={() => setSteps((prev) => prev.filter((item) => item.key !== row.key))}
            >
              <MeySelect
                element="sun"
                value={row.certainty}
                onChange={(event) =>
                  setSteps((prev) =>
                    prev.map((item) =>
                      item.key === row.key ? { ...item, certainty: event.target.value as MeyStepCertainty } : item,
                    ),
                  )
                }
                aria-label="Process certainty"
              >
                {MEY_STEP_CERTAINTIES.map((certainty) => (
                  <option key={certainty} value={certainty}>
                    {certainty}
                  </option>
                ))}
              </MeySelect>
            </RowInput>
          ))}
          <div>
            <MeyActionButton
              element="sun"
              color="water"
              icon="plus"
              label="Add process"
              text="+"
              onClick={() => setSteps((prev) => [...prev, { key: key(), name: "", certainty: "known" }])}
            />
          </div>
        </fieldset>
        )}

      </div>
      <div className="grid content-start gap-3 lg:sticky lg:top-4">
        <div className="rounded-lg border border-av-line bg-card p-2">
          <p className="m-0 truncate text-sm opacity-80">
            <span className="font-bold">{cleanInputs.map((row) => row.name.trim()).join(" + ") || "?"}</span>{" "}
            <span className="font-bold">▸ {name.trim() || "…"}</span>{" "}
            <span className="opacity-70">▸ {cleanOutcomes.map((row) => row.name.trim()).join(" · ") || "?"}</span>
          </p>
        </div>

        {step === 3 && (
        <fieldset className="grid gap-2 rounded-lg border border-av-line bg-card p-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold">
            <GameIcon name="drop" size={13} /> crafts · possibilities, not promises
          </span>
          {outcomes.map((row) => (
            <RowInput
              key={row.key}
              value={row.name}
              onChange={(value) =>
                setOutcomes((prev) => prev.map((item) => (item.key === row.key ? { ...item, name: value } : item)))
              }
              placeholder="What might come out?"
              label="Outcome"
              canRemove={outcomes.length > 1}
              onRemove={() => setOutcomes((prev) => prev.filter((item) => item.key !== row.key))}
            >
              <MeySelect
                element="sun"
                value={row.outcomeKind}
                onChange={(event) =>
                  setOutcomes((prev) =>
                    prev.map((item) =>
                      item.key === row.key ? { ...item, outcomeKind: event.target.value as MeyOutcomeKind } : item,
                    ),
                  )
                }
                aria-label="Outcome kind"
              >
                {MEY_OUTCOME_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {MEY_OUTCOME_KIND_LABEL[kind]}
                  </option>
                ))}
              </MeySelect>
              <MeySelect
                element="sun"
                value={row.likelihood}
                onChange={(event) =>
                  setOutcomes((prev) =>
                    prev.map((item) =>
                      item.key === row.key ? { ...item, likelihood: event.target.value as MeyLikelihood } : item,
                    ),
                  )
                }
                aria-label="Outcome likelihood"
              >
                {MEY_LIKELIHOODS.map((likelihood) => (
                  <option key={likelihood} value={likelihood}>
                    {MEY_LIKELIHOOD_LABEL[likelihood]}
                  </option>
                ))}
              </MeySelect>
            </RowInput>
          ))}
          <div>
            <MeyActionButton
              element="sun"
              color="water"
              icon="plus"
              label="Add craft"
              text="+"
              onClick={() =>
                setOutcomes((prev) => [...prev, { key: key(), name: "", outcomeKind: "intended", likelihood: "unknown" }])
              }
            />
          </div>
        </fieldset>
        )}

        {step === 4 && (
        <div className="grid gap-2">
          <fieldset className="grid content-start gap-2 rounded-lg border border-av-line bg-card p-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold">
              <GameIcon name="pin" size={13} /> conditions
            </span>
            {conditions.map((row) => (
              <RowInput
                key={row.key}
                value={row.name}
                onChange={(value) =>
                  setConditions((prev) => prev.map((item) => (item.key === row.key ? { ...item, name: value } : item)))
                }
                placeholder="Time, place…"
                label="Condition"
                canRemove={conditions.length > 1}
                onRemove={() => setConditions((prev) => prev.filter((item) => item.key !== row.key))}
              />
            ))}
            <div>
              <MeyActionButton
                element="sun"
                color="water"
                icon="plus"
                label="Add condition"
                text="+"
                onClick={() => setConditions((prev) => [...prev, { key: key(), name: "" }])}
              />
            </div>
          </fieldset>
          <fieldset className="grid content-start gap-2 rounded-lg border border-av-line bg-card p-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold">
              <GameIcon name="help" size={13} /> mystery
            </span>
            {unknowns.map((row) => (
              <RowInput
                key={row.key}
                value={row.name}
                onChange={(value) =>
                  setUnknowns((prev) => prev.map((item) => (item.key === row.key ? { ...item, name: value } : item)))
                }
                placeholder="What don't you know?"
                label="Mystery"
                canRemove={unknowns.length > 1}
                onRemove={() => setUnknowns((prev) => prev.filter((item) => item.key !== row.key))}
              />
            ))}
            <div>
              <MeyActionButton
                element="sun"
                color="water"
                icon="plus"
                label="Add mystery"
                text="+"
                onClick={() => setUnknowns((prev) => [...prev, { key: key(), name: "" }])}
              />
            </div>
          </fieldset>
        </div>
        )}

        {step === 4 && manifestings.length > 0 && (
          <fieldset className="grid gap-1.5 rounded-lg border border-dashed border-av-line bg-card p-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold">
              <GameIcon name="layers" size={13} /> about other manifestations?
            </span>
            {manifestings.map((m) => (
              <label key={m.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={metaIds.includes(m.id)}
                  onChange={(event) =>
                    setMetaIds((prev) => (event.target.checked ? [...prev, m.id] : prev.filter((id) => id !== m.id)))
                  }
                />
                {m.name}
              </label>
            ))}
          </fieldset>
        )}

        {step === 5 && (
          <div className="grid gap-2 rounded-lg border border-av-line bg-card p-3">
            <p className="m-0 text-sm font-bold">Review the manifestation</p>
            <dl className="m-0 grid gap-1.5 text-sm">
              <div className="flex gap-2"><dt className="font-bold opacity-70">Name</dt><dd className="m-0">{name.trim() || "?"}</dd></div>
              <div className="flex gap-2"><dt className="font-bold opacity-70">Target</dt><dd className="m-0">{targetMode === "existing" ? (nodesOfKind(nodes, "target").find((t) => t.id === targetId)?.name ?? "?") : (targetName.trim() || "?")}</dd></div>
              <div className="flex gap-2"><dt className="font-bold opacity-70">Resources</dt><dd className="m-0">{cleanInputs.map((r) => r.name.trim()).join(" + ") || "—"}</dd></div>
              <div className="flex gap-2"><dt className="font-bold opacity-70">Process</dt><dd className="m-0">{steps.map((r) => r.name.trim()).filter(Boolean).join(" ▸ ") || "—"}</dd></div>
              <div className="flex gap-2"><dt className="font-bold opacity-70">Crafts</dt><dd className="m-0">{cleanOutcomes.map((r) => r.name.trim()).join(" · ") || "—"}</dd></div>
              <div className="flex gap-2"><dt className="font-bold opacity-70">Conditions</dt><dd className="m-0">{conditions.map((r) => r.name.trim()).filter(Boolean).join(", ") || "—"}</dd></div>
              <div className="flex gap-2"><dt className="font-bold opacity-70">Mysteries</dt><dd className="m-0">{unknowns.map((r) => r.name.trim()).filter(Boolean).join(", ") || "—"}</dd></div>
            </dl>
            <div>
              <MeyActionButton element="sun" color="air" icon="check" label="Shelve manifestation" text="Shelve it" onClick={save} disabled={busy} />
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {step > 0 && (
            <button
              type="button"
              onClick={() => { setError(null); setStep((s) => s - 1); }}
              className="rounded-md border border-av-line bg-card px-4 py-2 text-sm font-bold"
            >
              ‹ Back
            </button>
          )}
          {step < STEPS.length - 1 && (
            <button
              type="button"
              onClick={next}
              className="rounded-md border border-av-line bg-card px-4 py-2 text-sm font-bold"
            >
              Next ›
            </button>
          )}
        </div>

        {error && (
          <p className="m-0 text-sm font-bold" role="alert">
            {error}
          </p>
        )}
      </div>
      </div>
      </BenchArena>

      <MeyFABSection
        element="sun"
        items={[
          { id: "shelve", label: busy ? "Shelving…" : "Shelve manifestation", icon: "check", color: "air", onClick: save, disabled: busy },
          { id: "cancel", label: "Cancel", icon: "x", color: "cross", onClick: () => router.push("/dev/manifest") },
        ]}
      />
    </>
  );
}
