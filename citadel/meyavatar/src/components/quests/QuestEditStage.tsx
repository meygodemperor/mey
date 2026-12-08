/**
 * The edit desk — loads the quest, hands it to the forge form in edit mode.
 * Missing ids explain themselves with a way back.
 */
"use client";

import Link from "next/link";
import { useMeyStoreRow } from "@meymatrix/pwa/react";
import { meyQuestsStore } from "@/lib/quests";
import QuestForm from "./QuestForm";

export default function QuestEditStage({ id }: { id: string }) {
  // Live row — `undefined` while the mirror loads, `null` when confirmed
  // absent. Stored quests paint on first render after the first prime.
  const quest = useMeyStoreRow(meyQuestsStore, id);

  if (quest === undefined) {
    return <p className="av-body">Opening…</p>;
  }

  if (quest === null) {
    return (
      <div className="grid gap-4">
        <p className="av-body">That quest isn&apos;t here — it may have been deleted.</p>
        <Link className="av-link" href="/dev/quests">
          Back to quests
        </Link>
      </div>
    );
  }

  return <QuestForm key={quest.id} quest={quest} />;
}
