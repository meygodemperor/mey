/**
 * The quest forge — a page that drafts single or multi quests. The primary
 * eye is the single completion mark; bonus rows pair an eye with points.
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
import {
  createMeyQuest,
  MEY_QUEST_EYES,
  updateMeyQuest,
  type MeyQuestBonusMark,
  type MeyQuestRow,
} from "@/lib/quests";

let nextKey = 1;

interface PartDraft {
  key: number;
  id?: string;
  name: string;
  bonusMarks: MeyQuestBonusMark[];
}

function emptyPart(): PartDraft {
  return { key: nextKey++, name: "", bonusMarks: [] };
}

/** Labeled eye field — the app's kicker heading over the kit picker. */
function EyeField({
  title,
  single = false,
  value,
  onChange,
  size,
}: {
  title: string;
  single?: boolean;
  value: MeyGatewayElement[];
  onChange: (next: MeyGatewayElement[]) => void;
  size: number;
}) {
  return (
    <span className="grid gap-1.5">
      <span className="av-kicker-tight">{title}</span>
      <MeyEyePicker
        element="sun"
        single={single}
        eyes={MEY_QUEST_EYES}
        value={value}
        onValueChange={onChange}
        labels={GATEWAY_TAGS}
        label={title}
        size={size}
      />
    </span>
  );
}

/** Eye + points rows for bonus marks, shared by single quests and parts. */
function BonusFields({
  value,
  onChange,
  idPrefix,
}: {
  value: MeyQuestBonusMark[];
  onChange: (next: MeyQuestBonusMark[]) => void;
  idPrefix: string;
}) {
  function add() {
    const unused = MEY_QUEST_EYES.find((eye) => !value.some((b) => b.element === eye));
    onChange([...value, { element: unused ?? "sun", points: 1 }]);
  }
  return (
    <span className="grid gap-1.5">
      <span className="av-kicker-tight">Bonus marks — pure score, never mark done</span>
      {value.map((bonus, i) => (
        <span key={`${idPrefix}-bonus-${i}`} className="flex flex-wrap items-center gap-2">
          <MeyEyePicker
            element="sun"
            single
            eyes={MEY_QUEST_EYES}
            value={[bonus.element]}
            onValueChange={(next) =>
              onChange(
                value.map((b, j) => (j === i ? { ...b, element: next[0] ?? "sun" } : b)),
              )
            }
            labels={GATEWAY_TAGS}
            label="Bonus eye"
            size={22}
          />
          <MeyInput
            type="number"
            min="0"
            value={String(bonus.points)}
            onChange={(e) =>
              onChange(
                value.map((b, j) =>
                  j === i
                    ? { ...b, points: Math.max(0, Math.floor(Number(e.target.value) || 0)) }
                    : b,
                ),
              )
            }
            aria-label="Bonus points"
            className="shrink-0"
            style={{ width: "4.5rem" }}
          />
          <MeyActionButton
            color="cross"
            icon="x"
            label="Remove bonus mark"
            onClick={() => onChange(value.filter((_, j) => j !== i))}
          />
        </span>
      ))}
      <span>
        <MeyActionButton color="water" icon="plus" label="Add bonus mark" onClick={add} />
      </span>
    </span>
  );
}

export default function QuestForm({ quest }: { quest?: MeyQuestRow }) {
  const router = useRouter();
  const [name, setName] = useState(quest?.name ?? "");
  const [description, setDescription] = useState(quest?.description ?? "");
  const [multi, setMulti] = useState(quest?.multi ?? false);
  const [primaryEye, setPrimaryEye] = useState<MeyGatewayElement>(quest?.primaryEye ?? "sun");
  const [bonusMarks, setBonusMarks] = useState<MeyQuestBonusMark[]>(
    quest && !quest.multi ? [...quest.bonusMarks] : [],
  );
  const [parts, setParts] = useState<PartDraft[]>(
    quest && quest.multi && quest.parts.length
      ? quest.parts.map((p) => ({
          key: nextKey++,
          id: p.id,
          name: p.name,
          bonusMarks: [...p.bonusMarks],
        }))
      : [emptyPart()],
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function setPart(key: number, patch: Partial<PartDraft>) {
    setParts((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  }

  async function save() {
    if (busy) return;
    if (!name.trim()) {
      setError("Give the quest a name.");
      return;
    }
    const trimmedParts = parts
      .map((p) => ({ ...p, name: p.name.trim() }))
      .filter((p) => p.name);
    if (multi && !trimmedParts.length) {
      setError("A multi quest needs at least one named part.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const input = {
        name,
        description,
        multi,
        primaryEye,
        bonusMarks,
        parts: trimmedParts.map((p) => ({
          id: p.id,
          name: p.name,
          bonusMarks: p.bonusMarks,
        })),
      };
      if (quest) {
        await updateMeyQuest(quest.id, input);
        router.push("/dev/quests");
      } else {
        await createMeyQuest(input);
        router.push("/dev/quests?tab=backlog");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="grid gap-4 select-text">
        <div className="grid gap-1.5 text-left">
          <MeyLabel htmlFor="quest-name">Name</MeyLabel>
          <MeyInput
            id="quest-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="What is the work?"
          />
        </div>

        <div className="grid gap-1.5 text-left">
          <MeyLabel htmlFor="quest-description">Description</MeyLabel>
          <MeyTextarea
            id="quest-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="What does it ask of you?"
          />
        </div>

        <EyeField
          title="Primary eye — shown next to the name"
          single
          value={[primaryEye]}
          onChange={(next) => setPrimaryEye(next[0] ?? "sun")}
          size={22}
        />

        <div className="flex items-center gap-3">
          <MeySwitch checked={multi} onCheckedChange={setMulti} aria-label="Multi quest" />
          <span className="text-sm">
            Multi — {multi ? "each part completes on its own" : "one work, one completion"}
          </span>
        </div>

        {!multi && <BonusFields value={bonusMarks} onChange={setBonusMarks} idPrefix="quest" />}

        {multi && (
          <div className="grid gap-3">
            <span className="av-kicker-tight">Parts — each only has a name and bonus marks</span>
            {parts.map((part, i) => (
              <div key={part.key} className="grid gap-2 rounded-lg border border-av-line p-3">
                <div className="flex items-center gap-2">
                  <MeyInput
                    value={part.name}
                    onChange={(e) => setPart(part.key, { name: e.target.value })}
                    placeholder={`Part ${i + 1}`}
                    aria-label={`Part ${i + 1} name`}
                    className="min-w-0 flex-1"
                  />
                  {parts.length > 1 && (
                    <MeyActionButton
                      color="cross"
                      icon="x"
                      label={`Remove part ${i + 1}`}
                      onClick={() => setParts((prev) => prev.filter((p) => p.key !== part.key))}
                    />
                  )}
                </div>
                <BonusFields
                  value={part.bonusMarks}
                  onChange={(bonusMarks) => setPart(part.key, { bonusMarks })}
                  idPrefix={`part-${part.key}`}
                />
              </div>
            ))}
            <span>
              <MeyActionButton
                color="water"
                icon="plus"
                label="Add part"
                onClick={() => setParts((prev) => [...prev, emptyPart()])}
              />
            </span>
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
        items={[
          {
            id: "save",
            label: busy ? (quest ? "Saving…" : "Forging…") : quest ? "Save changes" : "Forge quest",
            icon: "check",
            color: "air",
            onClick: () => void save(),
            disabled: busy,
          },
          {
            id: "cancel",
            label: "Cancel",
            icon: "x",
            color: "cross",
            onClick: () => router.push("/dev/quests"),
          },
        ]}
      />
    </>
  );
}
