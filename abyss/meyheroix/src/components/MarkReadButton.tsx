"use client";

import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";

/** Marks all of the signed-in hero's notifications read (route handler). */
export default function MarkReadButton() {
  const router = useRouter();
  async function markAll() {
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    }).catch(() => undefined);
    router.refresh();
  }
  return (
    <MeyButton variant="outline" size="sm" onClick={() => void markAll()}>
      Mark all read
    </MeyButton>
  );
}
