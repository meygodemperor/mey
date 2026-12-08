/**
 * The quests stage — Active / Completed / Backlog tabs of expandable quest
 * cards. Seeds land on first visit; the live mirror paints stored quests on
 * first render, so navigating back never flashes empty tabs.
 */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  MeySkeletonText,
  MeyTabLabel,
  MeyTabs,
  MeyTabsContent,
  MeyTabsList,
  MeyTabsTrigger,
} from "@meymatrix/ui";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import GameIcon from "@/components/dev/manifesting/GameIcon";
import {
  ensureMeyQuestSeeds,
  meyQuestsStore,
  type MeyQuestStatus,
} from "@/lib/quests";
import QuestCard from "./QuestCard";

const TABS: Array<{ value: MeyQuestStatus; label: string; empty: string; icon: Parameters<typeof GameIcon>[0]["name"] }> = [
  { value: "active", label: "Active", empty: "No active quests — forge one, or wake one from the backlog.", icon: "bolt" },
  { value: "completed", label: "Completed", empty: "Nothing completed yet — the work is waiting.", icon: "check" },
  { value: "backlog", label: "Backlog", empty: "The backlog is clear — forge a quest to fill it.", icon: "clock" },
];

function initialTab(searchParams: URLSearchParams): MeyQuestStatus {
  const tab = searchParams.get("tab");
  return TABS.some((t) => t.value === tab) ? (tab as MeyQuestStatus) : "active";
}

export default function QuestsStage() {
  const searchParams = useSearchParams();
  // Live snapshot — `null` while the mirror loads (cold start only). After
  // the first prime this serves stored quests synchronously. Quest writes
  // patch the snapshot, so no manual reload or event listener is needed.
  const rows = useMeyStoreRows(meyQuestsStore);
  const [tab, setTab] = useState<MeyQuestStatus>(() => initialTab(searchParams));

  useEffect(() => {
    // Seeds land once; the write patches the snapshot and re-renders us.
    void ensureMeyQuestSeeds().catch((err) => console.error("[quests] seeds failed:", err));
  }, []);

  const quests = useMemo(() => rows ?? null, [rows]);
  const count = (status: MeyQuestStatus) => quests?.filter((q) => q.status === status).length ?? 0;

  return (
    <section className="av-section-tight">
      <div className="av-container grid gap-6">
        {quests === null ? (
          <div className="grid gap-4" aria-label="Opening quests">
            <MeySkeletonText element="sun" lines={5} />
          </div>
        ) : (
        <MeyTabs value={tab} onValueChange={(v) => setTab(v as MeyQuestStatus)}>
          <MeyTabsList className="max-w-full">
            {TABS.map((t) => (
              <MeyTabsTrigger
                key={t.value}
                value={t.value}
                aria-label={`${t.label} (${count(t.value)})`}
                title={`${t.label} (${count(t.value)})`}
              >
                <MeyTabLabel
                  value={t.value}
                  icon={<GameIcon name={t.icon} size={15} />}
                  label={
                    <>
                      {t.label} ({count(t.value)})
                    </>
                  }
                  badge={count(t.value)}
                />
              </MeyTabsTrigger>
            ))}
          </MeyTabsList>
          {TABS.map((t) => {
            const tabRows = quests.filter((q) => q.status === t.value);
            return (
              <MeyTabsContent key={t.value} value={t.value} className="grid gap-4">
                {tabRows.length === 0 ? (
                  <p className="av-body">{t.empty}</p>
                ) : (
                  tabRows.map((quest) => (
                    <QuestCard key={quest.id} quest={quest} />
                  ))
                )}
              </MeyTabsContent>
            );
          })}
        </MeyTabs>
        )}
      </div>
    </section>
  );
}
