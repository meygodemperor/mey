"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyTag } from "@meymatrix/ui";

/** EnrolButton — starts a programme (idempotent on the server). */
export default function EnrolButton({
  programmeId,
  enrolled,
}: {
  programmeId: string;
  enrolled: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  if (enrolled) {
    return <MeyTag>Enrolled — stage one is yours to repeat</MeyTag>;
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <MeyButton
        size="sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const res = await fetch("/api/enrolments", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ programmeId }),
          });
          setBusy(false);
          if (!res.ok) {
            const j = (await res.json().catch(() => ({}))) as Record<string, unknown>;
            setNote(String(j.error ?? "enrolment failed"));
            return;
          }
          router.refresh();
        }}
      >
        {busy ? "Starting…" : "Start programme"}
      </MeyButton>
      {note && (
        <span role="alert" className="text-sm" style={{ color: "var(--mey-danger)" }}>
          {note}
        </span>
      )}
    </span>
  );
}
