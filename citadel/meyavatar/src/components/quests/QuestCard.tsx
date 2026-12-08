/**
 * One quest as an expandable card. Clicking anywhere but a button expands it
 * (description, and per-part rows for multi quests). Single quests carry a
 * MeyActionButton check; multi quests complete part by part, so the card
 * itself has none — only a parts tally.
 */
"use client";

import { useState, type CSSProperties } from "react";
import { MeyActionButton, MeyCard } from "@meymatrix/ui";
import {
  activateMeyQuest,
  completeMeyQuest,
  completeMeyQuestPart,
  deleteMeyQuest,
  questPrimaryEye,
  uncompleteMeyQuest,
  uncompleteMeyQuestPart,
  type MeyQuestRow,
  type MeyQuestStatus,
} from "@/lib/quests";
import { QuestBonusChips, QuestMarkEye } from "./QuestMarkChips";

function statusAction(status: MeyQuestStatus): string | null {
  if (status === "backlog") return "Activate";
  if (status === "completed") return "Reopen";
  return null;
}

export default function QuestCard({
  quest,
  onChanged,
}: {
  quest: MeyQuestRow;
  /** Legacy hook — snapshot updates render the parent, so this is optional. */
  onChanged?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      onChanged?.();
    } finally {
      setBusy(false);
    }
  }

  const doneParts = quest.parts.filter((p) => p.done).length;
  const action = statusAction(quest.status);

  return (
    <MeyCard
      element="sun"
      interactive
      onClick={(event) => {
        // Buttons do their own work — everything else toggles the fold.
        if ((event.target as HTMLElement).closest("button")) return;
        setExpanded((v) => !v);
      }}
      className="w-full cursor-pointer text-left"
      data-quest-card
      data-quest-id={quest.id}
      data-expanded={expanded}
    >
      <div className="grid min-w-0 gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <QuestMarkEye element={questPrimaryEye(quest)} />
          <h3 className="font-heading min-w-0 flex-1 truncate text-xl leading-tight font-bold">
            {quest.name}
          </h3>
          {!quest.multi && <QuestBonusChips marks={quest.bonusMarks} />}
          {!quest.multi &&
            (quest.done ? (
              <MeyActionButton
                element="sun"
                color="cross"
                icon="x"
                label={`Unmark ${quest.name}`}
                disabled={busy}
                onClick={() => void run(() => uncompleteMeyQuest(quest.id))}
                className="shrink-0"
              />
            ) : (
              <MeyActionButton
                element="sun"
                color="air"
                icon="check"
                label={`Complete ${quest.name}`}
                disabled={busy}
                onClick={() => void run(() => completeMeyQuest(quest.id))}
                className="shrink-0"
              />
            ))}
        </div>
        {quest.multi && (
          <div
            role="progressbar"
            aria-valuenow={doneParts}
            aria-valuemin={0}
            aria-valuemax={quest.parts.length}
            aria-label={`${doneParts} of ${quest.parts.length} parts complete`}
            className="flex w-full gap-1"
          >
            {quest.parts.map((part, i) => (
              <span
                key={part.id}
                aria-hidden="true"
                className={
                  i < doneParts
                    ? "h-2.5 flex-1 rounded-full bg-av-accent"
                    : "h-2.5 flex-1 rounded-full bg-av-ink/15"
                }
              />
            ))}
          </div>
        )}
      </div>

      {expanded && (
        <div className="mt-4 grid gap-4 border-t border-av-line pt-4">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {action && (
              <MeyActionButton
                element="sun"
                color="air"
                icon="plus"
                label={`${action} ${quest.name}`}
                text={action}
                disabled={busy}
                onClick={() => void run(() => activateMeyQuest(quest.id))}
              />
            )}
            <MeyActionButton
              element="sun"
              color="water"
              icon="pencil"
              label={`Edit ${quest.name}`}
              text="Edit"
              href={`/dev/quests/${quest.id}/edit`}
            />
            <MeyActionButton
              element="sun"
              color="cross"
              icon="x"
              label={`Delete ${quest.name}`}
              text="Delete"
              disabled={busy}
              onClick={() => {
                if (window.confirm(`Delete "${quest.name}" and its banked points?`)) {
                  void run(() => deleteMeyQuest(quest.id));
                }
              }}
            />
          </div>
          {quest.description && <p className="av-body m-0">{quest.description}</p>}

          {quest.multi && (
            <div className="grid gap-2">
              {quest.parts.map((part) => (
                <MeyCard
                  key={part.id}
                  element="sun"
                  className="min-w-0"
                  style={{ "--card-pad": "0.75rem" } as CSSProperties}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <p
                      className={
                        part.done
                          ? "m-0 min-w-0 flex-1 truncate line-through opacity-60"
                          : "m-0 min-w-0 flex-1 truncate font-bold"
                      }
                    >
                      {part.name}
                    </p>
                    <QuestBonusChips marks={part.bonusMarks} />
                    {part.done ? (
                      <MeyActionButton
                        element="sun"
                        color="cross"
                        icon="x"
                        label={`Unmark ${part.name}`}
                        disabled={busy}
                        onClick={() => void run(() => uncompleteMeyQuestPart(quest.id, part.id))}
                        className="shrink-0"
                      />
                    ) : (
                      <MeyActionButton
                        element="sun"
                        color="air"
                        icon="check"
                        label={`Complete ${part.name}`}
                        disabled={busy}
                        onClick={() => void run(() => completeMeyQuestPart(quest.id, part.id))}
                        className="shrink-0"
                      />
                    )}
                  </div>
                </MeyCard>
              ))}
            </div>
          )}
        </div>
      )}
    </MeyCard>
  );
}
