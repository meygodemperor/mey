"use client";

import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui/button";

/** Way out of the offline fallback — retry the page or step back. */
export default function MeyOfflineActions() {
  const router = useRouter();
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <MeyButton element="sun" onClick={() => window.location.reload()}>
        Try again
      </MeyButton>
      <MeyButton
        element="sun"
        variant="ghost"
        onClick={() => {
          if (window.history.length > 1) router.back();
          else router.replace("/");
        }}
      >
        Go back
      </MeyButton>
    </div>
  );
}
