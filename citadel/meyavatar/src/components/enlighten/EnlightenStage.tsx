/**
 * The journal shelf — master-detail: the card list left, the newest
 * entry open on the right at desktop width (auto-selected, no
 * navigation needed); on mobile the list alone until a tap routes to
 * the entry page. One combined FAB rail at the top: New entry always,
 * plus Edit/Delete for the open entry when the shelf has one.
 * Skeleton/empty states render only once the mirror has spoken.
 */
"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { MeyActionButton, MeyCard, MeyEye, MeyEyeTag, MeyFABSection, MeyMasterDetailLayout } from "@meymatrix/ui";
import { deleteMeyJournalEntry } from "@/lib/enlighten";
import JournalCardList, { useSortedJournalEntries } from "./JournalCardList";
import JournalDeleteDialog from "./JournalDeleteDialog";
import JournalEntryStage from "./JournalEntryStage";

const HEIGHT_STYLE = {
  ["--mey-master-detail-height"]: "calc(100dvh - var(--mey-wallpaper-inset, 0px))",
  ["--mey-master-detail-pad-top"]: "8.75rem",
  ["--mey-master-detail-max"]: "77.5rem",
} as CSSProperties;

export default function EnlightenStage() {
  const router = useRouter();
  const entries = useSortedJournalEntries();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const newest = entries && entries.length > 0 ? entries[0] : null;
  /* Mobile shelf shows only New — Edit/Delete act on the open entry,
   * which on mobile lives on its own page (with its own rail there).
   * The three-button merged rail is desktop-only. */
  const [narrowLayout, setNarrowLayout] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767.98px)");
    const sync = () => setNarrowLayout(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  async function remove() {
    if (busy || !newest) return;
    setBusy(true);
    try {
      await deleteMeyJournalEntry(newest.id);
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  const content =
    entries === null ? (
      <div className="grid gap-4" aria-label="Opening journal">
        {[0, 1].map((i) => (
          <MeyCard key={i} element="sun" className="w-full animate-pulse">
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
      <MeyMasterDetailLayout
        className="md:-mt-[140px]"
        style={HEIGHT_STYLE}
        listLabel="Journal entries"
        detailLabel="Journal entry"
        list={
          <JournalCardList
            selectedId={newest!.id}
            onSelect={(id) => router.replace(`/enlighten/${id}`)}
          />
        }
        detail={<JournalEntryStage id={newest!.id} embedded />}
      />
    );

  return (
    <>
      {content}
      <MeyFABSection
        element="sun"
        items={[
          { id: "new", label: "New entry", icon: "plus", color: "water", href: "/enlighten/new" },
          ...(newest && !narrowLayout
            ? [
                {
                  id: "edit",
                  label: "Edit entry",
                  icon: "pencil" as const,
                  color: "water" as const,
                  href: `/enlighten/${newest.id}/edit`,
                },
                {
                  id: "delete",
                  label: "Delete",
                  icon: "x" as const,
                  color: "cross" as const,
                  onClick: () => setConfirming(true),
                  disabled: busy,
                },
              ]
            : []),
        ]}
      />
      {newest && (
        <JournalDeleteDialog
          entry={newest}
          open={confirming}
          busy={busy}
          onClose={() => setConfirming(false)}
          onConfirm={() => void remove()}
        />
      )}
    </>
  );
}
