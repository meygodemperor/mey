"use client";

import { useRouter } from "next/navigation";
import { GuestGate } from "@meygod/core";
import { recordGate } from "@/lib/actions";

/** EventGate — core gate + slug routing + live record. Navigates first so a
 * hanging record can never stall the hero; the write lands in the background. */
export function EventGate({ slug, roster, initialGuest }: { slug: string; roster: string[]; initialGuest?: string }) {
  const router = useRouter();
  return (
    <GuestGate
      roster={roster}
      initialGuest={initialGuest}
      onContinue={(guest, attending) => {
        router.push(`/${slug}/survey?guest=${encodeURIComponent(guest)}&attending=${attending}`);
        Promise.race([
          recordGate(slug, guest, attending),
          new Promise((_, reject) => setTimeout(() => reject(new Error("record timeout")), 4000)),
        ]).catch(() => {});
      }}
    />
  );
}
