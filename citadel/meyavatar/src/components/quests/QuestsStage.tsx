/**
 * The quests stage — real quest rows in a MeyActionCard list on the left,
 * the selected quest's detail on the right: eye, progress, parts bound to
 * manifestations, and the quest's own script (interpreted by the cloud
 * evaluator; shown here verbatim, parse errors inline). Unscripted quests
 * keep the manual complete/reopen controls from `src/lib/quests.ts`.
 */
"use client";

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import {
  MeyActionButton,
  MeyActionCard,
  MeyCard,
  MeyEye,
  MeyMasterDetailLayout,
  SHARED_VIEW_BOX,
  viewportForEye,
  type MeyGatewayElement,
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

const SCRIPT_TOKEN =
  /"[^"]*"|#[^\n]*|\b(?:on|when|do)\b|\b(?:score|event|quest)(?:\.[A-Za-z]+)+\b|\bthreshold\b|\b\d+(?:\.\d+)?\b/g;

/** Syntax-tinted nodes for one script line — keywords, strings, vars, numbers, comments. */
function scriptLineNodes(line: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let tokenIndex = 0;
  for (const match of line.matchAll(SCRIPT_TOKEN)) {
    const start = match.index ?? 0;
    if (start > cursor) nodes.push(line.slice(cursor, start));
    const token = match[0];
    const className = token.startsWith("#")
      ? "text-white/40 italic"
      : token.startsWith('"')
        ? "text-[#f9c440]"
        : token === "on" || token === "when" || token === "do"
          ? "font-bold text-[#ff6a3d]"
          : /^\d/.test(token)
            ? "text-[#22e06a]"
            : "text-[#5fdcff]";
    nodes.push(
      <span key={tokenIndex} className={className}>
        {token}
      </span>,
    );
    tokenIndex += 1;
    cursor = start + token.length;
  }
  if (cursor < line.length) nodes.push(line.slice(cursor));
  return nodes;
}

/** The quest's script as a proper code block — numbered, tinted, nothing around it. */
function ScriptCode({
  script,
  threshold,
  awardedToday,
}: {
  script: string;
  threshold?: number;
  awardedToday: number;
}) {
  const lines = script.replace(/\n+$/, "").split("\n");
  return (
    <div className="w-full max-w-[34rem] overflow-hidden rounded border-2 border-black bg-[#101010] text-left text-[#f3efe6]">
      {threshold != null || awardedToday > 0 ? (
        <div className="flex flex-wrap items-center justify-end gap-2 border-b border-white/15 px-3 py-2 font-mono text-[0.7rem] tracking-wide text-white/60">
          <span className="flex gap-3">
            {threshold != null ? <span>threshold {threshold}</span> : null}
            {awardedToday > 0 ? <span className="text-[#22e06a]">+{awardedToday} today</span> : null}
          </span>
        </div>
      ) : null}
      <pre className="overflow-x-auto p-3 font-mono text-[0.82rem] leading-6" aria-label="Quest script">
        <code className="grid min-w-max">
          {lines.map((line, index) => (
            <span key={index} className="flex gap-3 whitespace-pre">
              <span aria-hidden="true" className="w-6 shrink-0 text-right text-white/30 select-none">
                {index + 1}
              </span>
              <span>{scriptLineNodes(line)}</span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/** The selected quest's panel — name, parts, and (for scripted quests) the script itself. */
function QuestDetail({
  quest,
  awardedToday,
}: {
  quest: MeyQuestRow;
  awardedToday: number;
}) {
  const eye = questPrimaryEye(quest);
  const scripted = (quest.script ?? "").trim() !== "";
  const parsed = scripted ? parseQuestScript(quest.script ?? "") : null;
  const triggerEye: "abyss" | "sky" = (quest.script ?? "").includes("manifestation.completed")
    ? "abyss"
    : "sky";
  const triggerLabel = triggerEye === "abyss" ? "manifest" : "transcend";
  const manifestationRows = useMeyStoreRows(meyManifestationsStore);
  const manifestationName = (id: string) =>
    manifestationRows?.find((m) => m.id === id)?.name ?? null;
  return (
    <MeyCard element="sun" className="w-full" style={{ "--card-radius": "0px" } as CSSProperties}>
      <div className="grid justify-items-center gap-4 pt-2 text-center">
        <MeyEye element={eye} size={DETAIL_EYE_SIZE} crop label={GATEWAY_TAGS[eye]} />
        <div className="grid justify-items-center gap-2">
          <h1 className="font-heading m-0 max-w-[28ch] text-balance text-3xl leading-tight font-bold">
            {quest.name}
          </h1>
          {quest.description ? (
            <p className="av-body m-0 max-w-[42ch] text-balance">{quest.description}</p>
          ) : null}
          {!quest.multi && scripted ? (
            <span className="inline-flex items-center gap-1.5 rounded border-2 border-black px-2 py-1 font-mono text-[0.7rem] tracking-[0.18em] text-av-ink/80 uppercase">
              <MeyEye element={triggerEye} size={18} crop label={GATEWAY_TAGS[triggerEye]} />
              {triggerLabel}
            </span>
          ) : null}
        </div>

        {quest.multi ? (
          <div className="grid w-full gap-2">
            {quest.parts.map((part) => (
              <div key={part.id} className="grid gap-2 rounded border-2 border-black p-3 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="av-body m-0 flex-1">
                    {part.done ? "✓ " : ""}
                    {part.name}
                  </span>
                  {part.bonusMarks.map((mark) => (
                    <span
                      key={mark.element}
                      className="inline-flex items-center gap-0.5"
                      role="img"
                      aria-label={`Reward ${mark.points} ${GATEWAY_TAGS[mark.element] ?? mark.element}`}
                    >
                      {Array.from({ length: Math.min(Math.max(mark.points, 1), 9) }).map((_, i) => (
                        <MeyEye key={i} element={mark.element} size={20} crop label="" />
                      ))}
                    </span>
                  ))}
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
                {part.manifestationId ? (
                  <div className="flex items-center gap-2.5 rounded border-2 border-black bg-av-paper-2 p-2.5">
                    <MeyEye element="abyss" size={28} crop label="" />
                    <span className="min-w-0 flex-1 truncate font-heading text-base font-bold text-av-ink">
                      {manifestationName(part.manifestationId) ?? "Manifestation"}
                    </span>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ) : !scripted ? (
          <div className="flex flex-wrap gap-3">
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
          <div className="grid gap-2">
            <ScriptCode
              script={quest.script ?? ""}
              threshold={quest.scriptState?.threshold}
              awardedToday={awardedToday}
            />
            {parsed && !parsed.ok ? (
              <div className="grid gap-1 font-mono text-xs leading-relaxed text-[#a31313]">
                {parsed.errors.map((err) => (
                  <p key={`${err.line}-${err.message}`} className="m-0">
                    line {err.line}: {err.message}
                  </p>
                ))}
              </div>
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

  const buffToday = (quest: MeyQuestRow) =>
    (awardRows ?? [])
      .filter((a) => a.questId === quest.id && a.day === today && a.id.includes(":script:"))
      .reduce((sum, a) => sum + a.points, 0);

  return (
    <MeyMasterDetailLayout
      style={HEIGHT_STYLE}
      className="quests-stage"
      listLabel="Quests"
      detailLabel="Quest detail"
      mobileView={mobileView}
      list={
        <div className="grid gap-4">
          {questRows === null ? (
            <p className="av-body m-0">Loading quests…</p>
          ) : quests.length === 0 ? (
            <p className="av-body m-0">No quests yet.</p>
          ) : (
            quests.map((quest) => {
              const eye = questPrimaryEye(quest);
              const bonusTotals = new Map<MeyGatewayElement, number>();
              const addMarks = (marks: MeyQuestRow["bonusMarks"]) => {
                for (const mark of marks) {
                  bonusTotals.set(mark.element, (bonusTotals.get(mark.element) ?? 0) + mark.points);
                }
              };
              if (quest.multi) {
                for (const part of quest.parts) addMarks(part.bonusMarks);
              } else {
                addMarks(quest.bonusMarks);
              }
              // Script awards carry no element of their own — they pay out
              // on the quest's primary eye (Microtranscendents: one sky).
              const parsedScript = parseQuestScript(quest.script ?? "");
              if (parsedScript.ok) {
                for (const rule of parsedScript.rules) {
                  for (const action of rule.actions) {
                    if (action.name !== "award") continue;
                    const points = Math.floor(Number(action.args[0]));
                    if (Number.isFinite(points) && points > 0) {
                      bonusTotals.set(eye, (bonusTotals.get(eye) ?? 0) + points);
                    }
                  }
                }
              }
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
                  actions={
                    bonusTotals.size > 0 ? (
                      <span
                        className="flex items-center gap-2"
                        role="img"
                        aria-label={`Bonus ${[...bonusTotals.entries()]
                          .map(([element, points]) => `${points} ${GATEWAY_TAGS[element] ?? element}`)
                          .join(", ")}`}
                      >
                        {[...bonusTotals.entries()].map(([element, points]) => (
                          <span key={element} className="flex items-center gap-0.5">
                            {Array.from({ length: Math.min(Math.max(points, 1), 9) }).map((_, i) => (
                              <MeyEye key={i} element={element} size={18} crop label="" />
                            ))}
                          </span>
                        ))}
                      </span>
                    ) : undefined
                  }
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
          <QuestDetail quest={selectedQuest} awardedToday={buffToday(selectedQuest)} />
        ) : (
          <></>
        )
      }
    />
  );
}
