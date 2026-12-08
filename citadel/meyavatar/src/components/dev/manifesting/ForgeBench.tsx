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
  MeyReviewList,
  MeySelect,
  MeyStepSection,
  MeyStepper,
  type MeyGatewayElement,
  type MeyReviewRow,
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
  const FORGE_STEPS: Array<{ value: string; label: string; icon: React.ReactNode }> = [
    { value: "0", label: "Target", icon: <GameIcon name="target" size={14} /> },
    { value: "1", label: "Resources", icon: <GameIcon name="box" size={14} /> },
    { value: "2", label: "Process", icon: <GameIcon name="arrow" size={14} /> },
    { value: "3", label: "Crafts", icon: <GameIcon name="drop" size={14} /> },
    { value: "4", label: "Field", icon: <GameIcon name="pin" size={14} /> },
    { value: "5", label: "Review", icon: <GameIcon name="check" size={14} /> },
  ];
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
    setStep((s) => Math.min(s + 1, FORGE_STEPS.length - 1));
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
      <div
        className="mx-auto grid w-full max-w-xl content-start gap-3 p-4 select-text"
        style={{
          border: "2px solid var(--foreground, #1a0b0b)",
          borderRadius: 10,
          background: "var(--card, #fff)",
          boxShadow: "5px 5px 0 var(--foreground, #1a0b0b)",
        }}
      >
      <div className="grid content-start gap-4 justify-items-start">
        <MeyStepper
          element="sun"
          steps={FORGE_STEPS}
          value={String(step)}
          onValueChange={(value) => { setError(null); setStep(Number(value)); }}
          aria-label="Forge progress"
          className="w-full justify-items-start"
        />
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
        <MeyStepSection
          element="sun"
          icon={<GameIcon name="target" size={13} />}
          title="target"
        >
          <div className="flex flex-wrap items-center gap-3 text-sm">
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
        </MeyStepSection>
        )}

        {step === 1 && (
        <MeyStepSection
          element="sun"
          icon={<GameIcon name="box" size={13} />}
          title="resources"
          count={cleanInputs.length || "?"}
        >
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
        </MeyStepSection>
        )}

        {step === 2 && (
        <MeyStepSection
          element="sun"
          icon={<GameIcon name="arrow" size={13} />}
          title="process"
        >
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
        </MeyStepSection>
        )}

      </div>

      {step === 3 && (
        <MeyStepSection
          element="sun"
          icon={<GameIcon name="drop" size={13} />}
          title="crafts"
          count={cleanOutcomes.length}
        >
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
        </MeyStepSection>
        )}

        {step === 4 && (
        <div className="grid gap-2">
          <MeyStepSection
            element="sun"
            icon={<GameIcon name="pin" size={13} />}
            title="conditions"
          >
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
          </MeyStepSection>
          <MeyStepSection
            element="sun"
            icon={<GameIcon name="help" size={13} />}
            title="mystery"
          >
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
          </MeyStepSection>
        </div>
        )}

        {step === 4 && manifestings.length > 0 && (
          <MeyStepSection
            element="sun"
            icon={<GameIcon name="layers" size={13} />}
            title="about other manifestations?"
          >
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
        </MeyStepSection>
        )}

        {step === 5 && (
          <MeyReviewList
            element="sun"
            title="Review the manifestation"
            rows={[
              { label: "Name", value: name.trim() || "?" },
              { label: "Target", value: targetMode === "existing" ? (nodesOfKind(nodes, "target").find((t) => t.id === targetId)?.name ?? "?") : (targetName.trim() || "?") },
              { label: "Resources", value: cleanInputs.map((r) => r.name.trim()).join(" + ") || "—" },
              { label: "Process", value: steps.map((r) => r.name.trim()).filter(Boolean).join(" ▸ ") || "—" },
              { label: "Crafts", value: cleanOutcomes.map((r) => r.name.trim()).join(" · ") || "—" },
              { label: "Conditions", value: conditions.map((r) => r.name.trim()).filter(Boolean).join(", ") || "—" },
              { label: "Mysteries", value: unknowns.map((r) => r.name.trim()).filter(Boolean).join(", ") || "—" },
            ] as MeyReviewRow[]}
            footer={
              <MeyActionButton element="sun" color="air" icon="check" label="Shelve manifestation" text="Shelve it" onClick={save} disabled={busy} />
            }
          />
        )}

        {step > 0 && step < FORGE_STEPS.length - 1 && (
          <MeyActionButton
            element="sun"
            color="cross"
            icon="x"
            label="Leave the forge"
            text="Cancel"
            onClick={() => router.push("/dev/manifest")}
            disabled={busy}
          />
        )}

        <div className="flex flex-wrap gap-2">
          {step > 0 && (
            <MeyActionButton
              element="sun"
              color="sun"
              icon="arrowLeft"
              label="Previous step"
              text="Back"
              onClick={() => { setError(null); setStep((s) => s - 1); }}
              disabled={busy}
            />
          )}
        </div>

        {error && (
          <p className="m-0 text-sm font-bold" role="alert">
            {error}
          </p>
        )}
      </div>

      <MeyFABSection
        element="sun"
        items={[
          ...(step < FORGE_STEPS.length - 1
            ? [
                {
                  id: "next",
                  label: "Next",
                  icon: "arrowRight" as const,
                  color: "water" as const,
                  onClick: next,
                  disabled: busy,
                },
              ]
            : [
                {
                  id: "shelve",
                  label: "Shelve manifestation",
                  icon: "check" as const,
                  color: "air" as const,
                  onClick: save,
                  disabled: busy,
                },
              ]),
          { id: "cancel", label: "Cancel", icon: "x", color: "cross", onClick: () => router.push("/dev/manifest") },
        ]}
      />
    </>
  );
}
