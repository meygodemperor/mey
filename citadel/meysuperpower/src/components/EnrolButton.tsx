"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";

export default function EnrolButton({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-2">
      <MeyButton
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const res = await fetch("/api/enrol", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ course_id: courseId }),
            });
            if (!res.ok) throw new Error(`enrol failed (${res.status})`);
            router.refresh();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Enrolment failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Enrolling…" : "Enrol free"}
      </MeyButton>
      {error && (
        <p role="alert" className="m-0 font-mono text-xs" style={{ color: "var(--mey-danger)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
