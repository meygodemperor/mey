/**
 * The edit desk — loads the entry, then hands it to the shared compose
 * component. Missing ids explain themselves with a way back.
 */
"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMeyStoreRow } from "@meymatrix/pwa/react";
import { meyJournalStore } from "@/lib/enlighten";

const JournalEditor = dynamic(() => import("./JournalEditor"), {
  ssr: false,
  loading: () => (
    <section className="av-section-tight">
      <div className="av-container">
        <p className="av-body">Opening…</p>
      </div>
    </section>
  ),
});

export default function JournalEditStage({ id }: { id: string }) {
  // Live row — `undefined` while the mirror loads, `null` when confirmed
  // absent. Stored entries paint on first render after the first prime.
  const entry = useMeyStoreRow(meyJournalStore, id);

  if (entry === undefined) {
    return (
      <section className="av-section-tight">
        <div className="av-container">
          <p className="av-body">Opening…</p>
        </div>
      </section>
    );
  }

  if (entry === null) {
    return (
      <section className="av-section-tight">
        <div className="av-container grid gap-4">
          <p className="av-body">That entry isn&apos;t here — it may have been deleted.</p>
          <Link className="av-link" href="/enlighten/journal">
            Back to the shelf
          </Link>
        </div>
      </section>
    );
  }

  return (
    /* BlockNote's pinned mobile scroll container — see JournalNewStage. */
    <div className="bn-scroll-container">
      <section className="av-section-tight">
        <div className="av-container">
          <JournalEditor entry={entry} />
        </div>
      </section>
    </div>
  );
}
