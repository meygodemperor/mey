"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";
import { signOut } from "@meymatrix/auth/client";
import { resetMeyStoreCache } from "@meymatrix/pwa/sync";

export default function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <MeyButton
      variant="outline"
      size="sm"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        resetMeyStoreCache("meygalaxy-worlds");
        resetMeyStoreCache("meygalaxy-designs");
        resetMeyStoreCache("meygalaxy-outbox");
        await signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      {busy ? "Signing out…" : "Sign out"}
    </MeyButton>
  );
}
