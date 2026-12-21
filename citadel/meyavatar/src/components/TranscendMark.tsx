/**
 * One eye's mark page — eye with its name tag, note, Cancel / Complete.
 * Same semantics as the old dialog: Cancel writes off (note kept), Complete
 * writes done (note optional), then back to the mandala.
 *
 * The board snapshot paints the stored mark on first render — no off/empty
 * flash on navigation. The form only mounts once the mirror confirms the
 * row, so its first paint is already correct.
 */
"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyEye, MeyEyeTag, MeyLabel, MeySkeleton, MeySkeletonText, MeyTextarea, type MeyGatewayElement } from "@meymatrix/ui";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { GATEWAY_TAGS } from "@/lib/gateway-tags";
import {
  meyTranscendStore,
  writeMeyTranscend,
  type MeyTranscendStatus,
} from "@/lib/transcend";
import { useMeyToday } from "@/lib/use-mey-today";

export default function TranscendMark({ element }: { element: MeyGatewayElement }) {
  // `undefined` while the mirror loads (cold start only) — a skeleton, never
  // a wrong off/empty form. After the first prime this is instant.
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const today = useMeyToday();
  if (boardRows === null) {
    return (
      <section className="av-section">
        <div className="av-container grid justify-items-center gap-6">
          <MeySkeleton element="sun" width={222} height={222} circle />
          <div className="grid w-full max-w-md gap-1.5">
            <MeySkeletonText element="sun" lines={3} />
          </div>
        </div>
      </section>
    );
  }
  const found = boardRows.find((r) => r.element === element && r.day === today);
  return (
    <MarkForm
      key={`${element}:${today}:${found?.id ?? "none"}`}
      element={element}
      initialStatus={found?.status ?? "off"}
      initialNote={found?.note ?? ""}
    />
  );
}

function MarkForm({
  element,
  initialStatus,
  initialNote,
}: {
  element: MeyGatewayElement;
  initialStatus: MeyTranscendStatus;
  initialNote: string;
}) {
  const router = useRouter();
  const [note, setNote] = useState(initialNote);
  const [status, setStatus] = useState<MeyTranscendStatus>(initialStatus);
  const [busy, setBusy] = useState(false);
  const initial = useRef<{ status: MeyTranscendStatus; note: string }>({ status: initialStatus, note: initialNote });
  // Once the form is touched, live snapshot moves pause — the store must
  // never clobber mid-edit typing. Navigation resets the latch.
  const dirtyRef = useRef(false);
  const touch = () => {
    dirtyRef.current = true;
  };

  // While untouched, follow the live snapshot (realtime marks from other
  // sessions land here). The store write patches the snapshot, so no fetch.
  const boardRows = useMeyStoreRows(meyTranscendStore);
  const today = useMeyToday();
  useEffect(() => {
    if (dirtyRef.current || boardRows === null) return;
    const row = boardRows.find((r) => r.element === element && r.day === today);
    const next = { status: row?.status ?? "off", note: row?.note ?? "" } as {
      status: MeyTranscendStatus;
      note: string;
    };
    initial.current = next;
    setStatus((prev) => (prev === next.status ? prev : next.status));
    setNote((prev) => (prev === next.note ? prev : next.note));
  }, [boardRows, element, today]);

  // Auto-completed eyes wear black ink on the solid tag here too — the
  // same generalized rule as the board mandala (any eye, not abyss-only).
  const liveRow = boardRows?.find((r) => r.element === element && r.day === today);
  const autoDone = !!liveRow?.auto && liveRow.status === "done" && status === "done";

  function back() {
    router.replace("/transcend");
  }

  async function persist(next: MeyTranscendStatus, text: string) {
    if (next === initial.current.status && text === initial.current.note) {
      back();
      return;
    }
    setBusy(true);
    try {
      await writeMeyTranscend(element, next, text);
    } finally {
      setBusy(false);
    }
    back();
  }

  return (
    <section className="av-section">
      <div className="av-container grid justify-items-center gap-6">
        <h1 className="sr-only">{GATEWAY_TAGS[element]}</h1>
        <MeyEye
          element={element}
          size={222}
          crop
          bottomTag={
            <MeyEyeTag
              element="sun"
              variant={status === "done" ? "solid" : "ink"}
              size="lg"
              cssVars={autoDone ? ({ "--primary-foreground": "#1a0b0b" } as CSSProperties) : undefined}
            >
              {GATEWAY_TAGS[element]}
            </MeyEyeTag>
          }
        />
        <div className="grid w-full max-w-md gap-1.5 text-left">
          <MeyLabel element="sun" htmlFor="transcend-note">
            Note
          </MeyLabel>
          <MeyTextarea
            id="transcend-note"
            value={note}
            onChange={(e) => {
              touch();
              setNote(e.target.value);
            }}
            disabled={busy}
            rows={4}
            placeholder="What did this ask of you?"
          />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <MeyButton element="sun" variant="ghost" disabled={busy} onClick={() => void persist("off", note)}>
            Cancel
          </MeyButton>
          <MeyButton element="sun" disabled={busy} onClick={() => void persist("done", note)}>
            {busy ? "Marking…" : "Complete"}
          </MeyButton>
        </div>
      </div>
    </section>
  );
}
