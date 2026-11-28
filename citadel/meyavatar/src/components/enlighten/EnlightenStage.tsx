/**
 * The journal shelf — newest-first entry cards. The live mirror paints
 * stored entries on first render; the empty invite only shows once the
 * mirror confirms the shelf is really empty.
 */
"use client";

import { useMemo } from "react";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { meyJournalStore } from "@/lib/enlighten";
import { byNewestJournal } from "@/lib/enlighten";
import { MeyActionButton, MeyCard, MeyEye, MeyEyeTag } from "@meymatrix/ui";
import JournalCard from "./JournalCard";

export default function EnlightenStage() {
  // `null` while the mirror loads (cold start only) — a skeleton, never the
  // empty shelf. After the first prime, remounts serve stored rows at once.
  const rows = useMeyStoreRows(meyJournalStore);
  const entries = useMemo(() => (rows === null ? null : [...rows].sort(byNewestJournal)), [rows]);

  return (
    <section className="av-section-tight">
      <div className="av-container grid gap-6">
        {entries === null ? (
          <div className="grid gap-4" aria-label="Opening journal">
            {[0, 1].map((i) => (
              <MeyCard key={i} element="sun" className="mx-auto w-full max-w-2xl animate-pulse">
                <div className="grid gap-2 py-2">
                  <div className="h-5 w-2/3 rounded bg-av-ink/10" />
                  <div className="h-4 w-full rounded bg-av-ink/10" />
                  <div className="h-4 w-5/6 rounded bg-av-ink/10" />
                </div>
              </MeyCard>
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="flex justify-center py-12">
            <MeyCard element="sun" className="mx-auto w-full max-w-md text-center">
              <div className="grid justify-items-center gap-6 py-4">
                <MeyEye
                  element="sky"
                  size={111}
                  crop
                  label="Sky watchful eye"
                  bottomTag={<MeyEyeTag element="sun" size="lg" variant="solid">Enlighten</MeyEyeTag>}
                />
                <div className="grid justify-items-center gap-1.5">
                  <p className="m-0 font-heading text-2xl leading-tight font-bold tracking-[0.02em] uppercase">
                    Your journal is empty
                  </p>
                  <p className="av-body m-0 max-w-[38ch] text-balance">
                    Tap + New entry below to write your first entry.
                  </p>
                  <MeyActionButton
                    element="sun"
                    color="water"
                    icon="plus"
                    label="New entry"
                    text="New entry"
                    href="/enlighten/new"
                    size="lg"
                    className="mt-3"
                  />
                </div>
              </div>
            </MeyCard>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {entries.map((entry) => (
              <JournalCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
