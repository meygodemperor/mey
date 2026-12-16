/**
 * The quests stage — real quest rows in a MeyActionCard list on the left,
 * the selected quest's detail on the right: eye, progress, parts bound to
 * manifestations, and the quest's own script (interpreted by the cloud
 * evaluator; shown here verbatim, parse errors inline). Unscripted quests
 * keep the manual complete/reopen controls from `src/lib/quests.ts`.
 */
"use client";

import { useMemo, useState, type CSSProperties } from "react";
import {
  MeyActionButton,
  MeyActionCard,
  MeyCard,
  MeyEye,
  MeyMasterDetailLayout,
  SHARED_VIEW_BOX,
  viewportForEye,
} from "@meymatrix/ui";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import {
  completeMeyQuest,
  completeMeyQuestPart,
  meyQuestAwardsStore,
  meyQuestsStore,
  questPrimaryEye,
  uncompleteMeyQuest,
  uncompleteMeyQuestPart,
  type MeyQuestRow,
} from "@/lib/quests";
import { meyManifestationsStore } from "@/lib/manifest";
import { parseQuestScript } from "@/lib/quest-script";
import { useMeyToday } from "@/lib/use-mey-today";

const HEIGHT_STYLE = {
  ["--mey-master-detail-height"]: "calc(100dvh - var(--mey-wallpaper-inset, 0px) - 11.25rem)",
  ["--mey-master-detail-max"]: "77.5rem",
} as CSSProperties;

const CARD_EYE_SIZE = 33;
const CARD_FRAME_WIDTH = viewportForEye(SHARED_VIEW_BOX, CARD_EYE_SIZE);

const DETAIL_EYE_SIZE = 66;

const STATUS_RANK: Record<MeyQuestRow["status"], number> = { active: 0, backlog: 1, completed: 2 };

function bonusText(marks: Array<{ element: string; points: number }>): string {
  if (marks.length === 0) return "";
  return marks.map((m) => `+${m.points} ${GATEWAY_TAGS[m.element as keyof typeof GATEWAY_TAGS] ?? m.element}`).join(" · ");
}

/** The selected quest's panel — eye, kicker, name, description, progress, script. */
function QuestDetail({
  quest,
  awardedToday,
  manifestationName,
}: {
  quest: MeyQuestRow;
  awardedToday: number;
  manifestationName: (id: string) => string | null;
}) {
  const eye = questPrimaryEye(quest);
  const scripted = (quest.script ?? "").trim() !== "";
  const parsed = scripted ? parseQuestScript(quest.script ?? "") : null;
  const doneParts = quest.parts.filter((p) => p.done).length;

  return (
    <MeyCard element="sun" className="w-full" style={{ "--card-radius": "0px" } as CSSProperties}>
      <div className="grid justify-items-center gap-4 pt-2 text-center">
        <MeyEye element={eye} size={DETAIL_EYE_SIZE} crop label={GATEWAY_TAGS[eye]} />
        <div className="grid justify-items-center gap-0.5">
          <p className="av-kicker-tight m-0">
            {[quest.status, quest.multi ? `multi · ${doneParts}/${quest.parts.length}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <h1 className="font-heading m-0 max-w-[28ch] text-balance text-3xl leading-tight font-bold">
            {quest.name}
          </h1>
          <p className="av-body m-0 mt-2 max-w-[42ch] text-balance">{quest.description}</p>
          {awardedToday > 0 ? (
            <p className="av-body m-0 mt-1">
              Buff active today · +{awardedToday}
            </p>
          ) : null}
        </div>

        {quest.multi ? (
          <div className="grid w-full max-w-[30rem] gap-2 text-left">
            {quest.parts.map((part) => {
              const bound = part.manifestationId ? manifestationName(part.manifestationId) : null;
              return (
                <div key={part.id} className="flex flex-wrap items-center gap-2">
                  <span className="av-body m-0 flex-1">
                    {part.done ? "✓ " : ""}
                    {part.name}
                    {bound ? <span className="opacity-70"> — {bound}</span> : null}
                    {bonusText(part.bonusMarks) ? (
                      <span className="opacity-70"> · {bonusText(part.bonusMarks)}</span>
                    ) : null}
                  </span>
                  {!scripted ? (
                    part.done ? (
                      <MeyActionButton
                        element="sun"
                        color="cross"
                        icon="x"
                        label={`Reopen ${part.name}`}
                        size="sm"
                        onClick={() => void uncompleteMeyQuestPart(quest.id, part.id)}
                      />
                    ) : (
                      <MeyActionButton
                        element="sun"
                        color="air"
                        icon="check"
                        label={`Complete ${part.name}`}
                        size="sm"
                        onClick={() => void completeMeyQuestPart(quest.id, part.id)}
                      />
                    )
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : !scripted ? (
          <div className="flex flex-wrap justify-center gap-3">
            {quest.done ? (
              <MeyActionButton
                element="sun"
                color="cross"
                icon="x"
                label="Reopen quest"
                text="Reopen"
                size="sm"
                onClick={() => void uncompleteMeyQuest(quest.id)}
              />
            ) : (
              <MeyActionButton
                element="sun"
                color="air"
                icon="check"
                label="Complete quest"
                text="Complete"
                size="sm"
                onClick={() => void completeMeyQuest(quest.id)}
              />
            )}
          </div>
        ) : null}

        {scripted ? (
          <div className="grid w-full max-w-[30rem] gap-2 text-left">
            <p className="av-kicker-tight m-0">Script — runs in the cloud</p>
            <pre className="m-0 overflow-x-auto rounded border-2 border-black p-3 text-left font-mono text-[0.8rem] leading-relaxed whitespace-pre">
              {quest.script}
            </pre>
            {parsed && !parsed.ok ? (
              <div className="grid gap-1">
                {parsed.errors.map((err) => (
                  <p key={`${err.line}-${err.message}`} className="av-body m-0">
                    Line {err.line}: {err.message}
                  </p>
                ))}
              </div>
            ) : null}
            {scripted && quest.scriptState?.threshold != null ? (
              <p className="av-body m-0 opacity-70">
                Bar to beat today: {quest.scriptState.threshold}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </MeyCard>
  );
}

export default function QuestsStage() {
  const questRows = useMeyStoreRows(meyQuestsStore);
  const awardRows = useMeyStoreRows(meyQuestAwardsStore);
  const manifestationRows = useMeyStoreRows(meyManifestationsStore);
  const today = useMeyToday();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Mobile flips between the list and the quest detail page; desktop shows both.
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");

  const quests = useMemo(() => {
    if (!questRows) return [];
    return [...questRows].sort(
      (a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.name.localeCompare(b.name),
    );
  }, [questRows]);

  const selectedQuest =
    quests.find((quest) => quest.id === selectedId) ?? quests[0] ?? null;

  const manifestationName = (id: string) =>
    manifestationRows?.find((m) => m.id === id)?.name ?? null;

  const buffToday = (quest: MeyQuestRow) =>
    (awardRows ?? [])
      .filter((a) => a.questId === quest.id && a.day === today && a.id.includes(":script:"))
      .reduce((sum, a) => sum + a.points, 0);

  return (
    <MeyMasterDetailLayout
      style={HEIGHT_STYLE}
      listLabel="Quests"
      detailLabel="Quest detail"
      mobileView={mobileView}
      onBack={() => setMobileView("list")}
      backLabel="Quests"
      list={
        <div className="grid gap-4">
          {questRows === null ? (
            <p className="av-body m-0">Loading quests…</p>
          ) : quests.length === 0 ? (
            <p className="av-body m-0">No quests yet.</p>
          ) : (
            quests.map((quest) => {
              const eye = questPrimaryEye(quest);
              return (
                <MeyActionCard
                  key={quest.id}
                  element="sun"
                  selected={quest.id === selectedQuest?.id}
                  onSelect={() => {
                    setSelectedId(quest.id);
                    setMobileView("detail");
                  }}
                  eye={
                    <span style={{ width: CARD_FRAME_WIDTH }} className="block shrink-0">
                      <MeyEye element={eye} fluid crop centerPupil label={GATEWAY_TAGS[eye]} />
                    </span>
                  }
                  kicker={quest.multi ? "Multi" : "Quest"}
                  title={quest.name}
                  data-quest-card
                  data-quest-id={quest.id}
                />
              );
            })
          )}
        </div>
      }
      detail={
        selectedQuest ? (
          <QuestDetail
            quest={selectedQuest}
            awardedToday={buffToday(selectedQuest)}
            manifestationName={manifestationName}
          />
        ) : (
          <></>
        )
      }
    />
  );
}
