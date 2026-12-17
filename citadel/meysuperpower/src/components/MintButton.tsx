"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";

export default function MintButton({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-2">
      <MeyButton
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setMessage(null);
          try {
            const res = await fetch("/api/certificates", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ course_id: courseId }),
            });
            const data = (await res.json().catch(() => ({}))) as {
              minted?: boolean;
              already?: boolean;
              code?: string;
              error?: string;
            };
            if (!res.ok) throw new Error(data.error ?? `mint failed (${res.status})`);
            setMessage(
              data.minted && data.code
                ? `Credential minted — code ${data.code}.`
                : data.already
                  ? `Already minted — code ${data.code}.`
                  : "Not yet: finish every lesson in this course first.",
            );
            router.refresh();
          } catch (e) {
            setMessage(e instanceof Error ? e.message : "Mint failed.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Minting…" : "Mint credential"}
      </MeyButton>
      {message && (
        <p role="status" className="m-0 font-mono text-xs" style={{ color: "var(--mey-text-muted)" }}>
          {message}
        </p>
      )}
    </div>
  );
}
