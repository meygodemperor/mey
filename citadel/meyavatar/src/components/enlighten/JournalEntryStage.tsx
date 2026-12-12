/**
 * One journal entry — eye, title, date, read-only body. Loads from the
 * local-first mirror; missing ids explain themselves with a way back.
 */
"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  MeyCard,
  MeyEye,
  MeyFABSection,
} from "@meymatrix/ui";
import { useMeyStoreRow } from "@meymatrix/pwa/react";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import {
  deleteMeyJournalEntry,
  formatJournalDay,
  meyJournalStore,
} from "@/lib/enlighten";

const JournalReader = dynamic(() => import("./JournalReader"), {
  ssr: false,
  loading: () => <p className="av-body">Opening…</p>,
});

import JournalDeleteDialog from "./JournalDeleteDialog";

const ENTRY_EYE_SIZE = 66;

export default function JournalEntryStage({ id }: { id: string }) {
  const router = useRouter();
  // Live row — `undefined` while the mirror loads (a skeleton, never a
  // wrong entry); the store write on delete/edit re-renders us in place.
  const entry = useMeyStoreRow(meyJournalStore, id);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function remove() {
    if (busy || !entry) return;
    setBusy(true);
    try {
      await deleteMeyJournalEntry(entry.id);
      router.push("/enlighten/journal");
    } finally {
      setBusy(false);
    }
  }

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
    <section className="av-section-tight">
      <div className="av-container grid gap-6">
        <MeyCard
          element="sun"
          className="mx-auto w-full max-w-4xl"
          style={{ "--card-radius": "0px" } as CSSProperties}
        >
          <div className="grid justify-items-center gap-4 pt-2 text-center">
            <MeyEye element={entry.eye} size={ENTRY_EYE_SIZE} crop label={GATEWAY_TAGS[entry.eye]} />
            <div className="grid justify-items-center gap-0.5">
              <p className="av-kicker-tight m-0">{formatJournalDay(entry.day)}</p>
              <h1 className="font-heading m-0 max-w-[28ch] text-balance text-3xl leading-tight font-bold">
                {entry.title}
              </h1>
            </div>
          </div>
          <JournalReader markdown={entry.content} />
        </MeyCard>
        <MeyFABSection
          element="sun"
          items={[
            {
              id: "back",
              label: "Back",
              icon: "arrowLeft",
              color: "sun",
              href: "/enlighten/journal",
            },
            {
              id: "edit",
              label: "Edit entry",
              icon: "pencil",
              color: "water",
              href: `/enlighten/${entry.id}/edit`,
            },
            {
              id: "delete",
              label: "Delete",
              icon: "x",
              color: "cross",
              onClick: () => setConfirming(true),
              disabled: busy,
            },
          ]}
        />
        <JournalDeleteDialog
          entry={entry}
          open={confirming}
          busy={busy}
          onClose={() => setConfirming(false)}
          onConfirm={() => void remove()}
        />
      </div>
    </section>
  );
}
