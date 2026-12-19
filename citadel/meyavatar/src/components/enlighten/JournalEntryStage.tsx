/**
 * One journal entry — eye, title, date, read-only body. The page form
 * wraps the body in the master-detail layout (card list left on
 * desktop, detail-only on mobile with a back button to the shelf);
 * `embedded` renders just the body for the shelf's detail pane.
 */
"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { MeyCard, MeyEye, MeyFABSection, MeyMasterDetailLayout } from "@meymatrix/ui";
import { useMeyStoreRow } from "@meymatrix/pwa/react";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import {
  deleteMeyJournalEntry,
  formatJournalDay,
  meyJournalStore,
} from "@/lib/enlighten";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import JournalCardList from "./JournalCardList";
import JournalDeleteDialog from "./JournalDeleteDialog";

const JournalReader = dynamic(() => import("./JournalReader"), {
  ssr: false,
  loading: () => <p className="av-body">Opening…</p>,
});

const ENTRY_EYE_SIZE = 66;

const HEIGHT_STYLE = {
  ["--mey-master-detail-height"]: "calc(100dvh - var(--mey-wallpaper-inset, 0px))",
  ["--mey-master-detail-pad-top"]: "8.75rem",
  ["--mey-master-detail-max"]: "77.5rem",
} as CSSProperties;

function JournalEntryBody({ id, embedded, showRail }: { id: string; embedded?: boolean; showRail?: boolean }) {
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

  const wrap = (inner: ReactNode) =>
    embedded ? (
      <>{inner}</>
    ) : (
      <section className="av-section-tight">
        <div className="av-container grid gap-6">{inner}</div>
      </section>
    );

  if (entry === undefined) {
    return wrap(<p className="av-body">Opening…</p>);
  }

  if (entry === null) {
    return wrap(
      <div className="grid gap-4">
        <p className="av-body">That entry isn&apos;t here — it may have been deleted.</p>
        <Link className="av-link" href="/enlighten/journal">
          Back to the shelf
        </Link>
      </div>,
    );
  }

  return wrap(
    <>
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
      {/* The page's single FAB rail (top, under the nav): the shelf
          combines New/Edit/Delete into it; the entry page shows
          Edit/Delete here. Embedded-without-rail renders no actions. */}
      {showRail && (
        <MeyFABSection
          element="sun"
          items={[
            {
              id: "edit",
              label: "Edit entry",
              icon: "pencil" as const,
              color: "water" as const,
              href: `/enlighten/${entry.id}/edit`,
            },
            {
              id: "delete",
              label: "Delete",
              icon: "x" as const,
              color: "cross" as const,
              onClick: () => setConfirming(true),
              disabled: busy,
            },
          ]}
        />
      )}
      <JournalDeleteDialog
        entry={entry}
        open={confirming}
        busy={busy}
        onClose={() => setConfirming(false)}
        onConfirm={() => void remove()}
      />
    </>,
  );
}

export default function JournalEntryStage({ id, embedded }: { id: string; embedded?: boolean }) {
  const router = useRouter();
  if (embedded) return <JournalEntryBody id={id} embedded />;

  return (
    <section className="av-section-tight" style={{ paddingTop: 0, paddingBottom: 0 }}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 px-[clamp(1.15rem,4vw,3rem)]">
        <div className="relative z-20">
        <SeatSlugHeader
          title="Journal"
          centerHref="/enlighten"
          eyes={[
            { element: "sky", label: "Enlighten", href: "/enlighten" },
            { element: "water", label: "Journal", href: "/enlighten/journal" },
          ]}
          prev={{ label: "Mandala", href: "/enlighten/mandala" }}
          next={{ label: "Mandala", href: "/enlighten/mandala" }}
        />
        </div>
        <MeyMasterDetailLayout
          className="md:-mt-[140px]"
          style={HEIGHT_STYLE}
          mobileView="detail"
          onBack={() => router.push("/enlighten/journal")}
          backLabel="Journal"
          listLabel="Journal entries"
          detailLabel="Journal entry"
          list={
            <JournalCardList
              selectedId={id}
              onSelect={(next) => router.replace(`/enlighten/${next}`)}
            />
          }
          detail={<JournalEntryBody id={id} embedded showRail />}
        />
      </div>
    </section>
  );
}
