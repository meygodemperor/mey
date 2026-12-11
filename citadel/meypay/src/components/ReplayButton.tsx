"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";

/** ReplayButton — re-delivers one logged webhook through the signed front door. */
export default function ReplayButton({ eventRowId }: { eventRowId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <MeyButton
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await fetch(`/api/webhooks/${eventRowId}/replay`, { method: "POST" });
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Replaying…" : "Replay"}
    </MeyButton>
  );
}
