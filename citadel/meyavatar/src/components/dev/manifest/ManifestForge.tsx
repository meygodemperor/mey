/**
 * Dev manifest forge — multipart: part 1 name + eye + why, part 2 rough
 * milestones. Mirrors the quest forge shape, dev store underneath.
 */
"use client";

import { useState } from "react";
import {
  MeyActionButton,
  MeyEyePicker,
  MeyFABSection,
  MeyInput,
  MeyLabel,
  MeySwitch,
  MeyTextarea,
  type MeyGatewayElement,
} from "@meymatrix/ui";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import { useRouter } from "next/navigation";
import { MEY_DEV_MANIFEST_EYES, createDevManifest } from "@/lib/dev/manifest";

interface MilestoneDraft {
  key: number;
  name: string;
  mystery: boolean;
}

let nextKey = 1;

function emptyMilestone(mystery = false): MilestoneDraft {
  return { key: nextKey++, name: "", mystery };
}

export default function ManifestForge() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [eye, setEye] = useState<MeyGatewayElement>("sun");
  const [why, setWhy] = useState("");
  const [milestones, setMilestones] = useState<MilestoneDraft[]>([emptyMilestone()]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function setDraft(key: number, patch: Partial<MilestoneDraft>) {
    setMilestones((prev) => prev.map((m) => (m.key === key ? { ...m, ...patch } : m)));
  }

  function nextPart() {
    if (!name.trim()) {
      setError("Give the manifestation a name.");
      return;
    }
    setError(null);
    setStep(2);
  }

  function save() {
    if (busy) return;
    const cleaned = milestones
      .map((m) => ({ ...m, name: m.name.trim() }))
      .filter((m) => m.mystery || m.name);
    if (!name.trim()) {
      setError("Give the manifestation a name.");
      return;
    }
    if (cleaned.length === 0) {
      setError("Give it at least one milestone — even a mystery counts.");
      return;
    }
    for (let i = 0; i < cleaned.length; i++) {
      if (cleaned[i].mystery && cleaned[i + 1]?.mystery) {
        setError("Two mysteries can't sit together — name one first.");
        return;
      }
      if (!cleaned[i].mystery && !cleaned[i].name) {
        setError("Name each milestone or mark it a mystery.");
        return;
      }
    }
    setError(null);
    setBusy(true);
    try {
      const row = createDevManifest({
        name,
        eye,
        why,
        milestones: cleaned.map((m) => ({ name: m.mystery ? undefined : m.name, mystery: m.mystery })),
      });
      router.push(`/dev/manifest/${row.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not forge the manifestation — try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <div className="grid gap-4 select-text">
        {step === 1 ? (
          <>
            <div className="grid gap-1.5 text-left">
              <MeyLabel htmlFor="dev-manifest-name">Name</MeyLabel>
              <MeyInput
                id="dev-manifest-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="What wants to exist?"
              />
            </div>
            <span className="grid gap-1.5">
              <span className="av-kicker-tight">Eye — an icon marker for the manifestation</span>
              <MeyEyePicker
                element="sun"
                single
                eyes={MEY_DEV_MANIFEST_EYES}
                value={[eye]}
                onValueChange={(nextEyes) => setEye(nextEyes[0] ?? "sun")}
                labels={GATEWAY_TAGS}
                label="Manifestation eye"
                size={22}
              />
            </span>
            <div className="grid gap-1.5 text-left">
              <MeyLabel htmlFor="dev-manifest-why">Why — the hunch (optional)</MeyLabel>
              <MeyTextarea
                id="dev-manifest-why"
                value={why}
                onChange={(e) => setWhy(e.target.value)}
                rows={3}
                placeholder="Why does this want to exist?"
              />
            </div>
          </>
        ) : (
          <div className="grid gap-3">
            <span className="av-kicker-tight">Rough milestones — broad chapters, they will move</span>
            {milestones.map((milestone, i) => (
              <div key={milestone.key} className="grid gap-2 rounded-lg border border-av-line p-3">
                <div className="flex items-center gap-2">
                  <MeyInput
                    value={milestone.name}
                    onChange={(e) => setDraft(milestone.key, { name: e.target.value, mystery: false })}
                    placeholder={milestone.mystery ? "Mystery — named later" : `Milestone ${i + 1}`}
                    aria-label={`Milestone ${i + 1} name`}
                    className="min-w-0 flex-1"
                    disabled={milestone.mystery}
                  />
                  {milestones.length > 1 && (
                    <MeyActionButton
                      element="sun"
                      color="cross"
                      icon="x"
                      label={`Remove milestone ${i + 1}`}
                      onClick={() => setMilestones((prev) => prev.filter((m) => m.key !== milestone.key))}
                    />
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <MeySwitch
                    checked={milestone.mystery}
                    onCheckedChange={(checked) => setDraft(milestone.key, { mystery: checked })}
                    aria-label={`Milestone ${i + 1} is a mystery`}
                  />
                  <span className="text-sm">Mystery — the gap we can name yet cannot fill</span>
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <MeyActionButton
                element="sun"
                color="water"
                icon="plus"
                label="Add milestone"
                text="Add milestone"
                onClick={() => setMilestones((prev) => [...prev, emptyMilestone()])}
              />
              <MeyActionButton
                element="sun"
                color="water"
                icon="plus"
                label="Add mystery milestone"
                text="Add mystery"
                onClick={() => setMilestones((prev) => [...prev, emptyMilestone(true)])}
              />
            </div>
          </div>
        )}

        {error && (
          <p className="m-0 text-sm font-bold" role="alert">
            {error}
          </p>
        )}
      </div>
      <MeyFABSection
        element="sun"
        items={
          step === 1
            ? [
                { id: "next", label: "Next", icon: "check", color: "air", onClick: nextPart },
                { id: "cancel", label: "Cancel", icon: "x", color: "cross", onClick: () => router.push("/dev/manifest") },
              ]
            : [
                {
                  id: "forge",
                  label: busy ? "Forging…" : "Forge manifestation",
                  icon: "check",
                  color: "air",
                  onClick: save,
                  disabled: busy,
                },
                { id: "back", label: "Back", icon: "x", color: "cross", onClick: () => setStep(1) },
              ]
        }
      />
    </>
  );
}
