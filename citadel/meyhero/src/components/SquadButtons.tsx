"use client";

/** Join/leave a squad — persisted signup rows via /api/squads. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";

export default function SquadJoinButton({ squadId, joined }: { squadId: string; joined: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [isJoined, setIsJoined] = useState(joined);

  async function act() {
    setBusy(true);
    const res = await fetch("/api/squads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: isJoined ? "leave" : "join", squad_id: squadId }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) {
      setIsJoined(!isJoined);
      router.refresh();
    }
  }

  return (
    <MeyButton size="sm" variant={isJoined ? "secondary" : "default"} disabled={busy} onClick={() => void act()}>
      {busy ? "One sec…" : isJoined ? "Leave squad ✓" : "Join squad"}
    </MeyButton>
  );
}
