"use client";

/**
 * Headless PWA mount — registers the worker, arms the sync flush, and
 * renders install/update banners. Mounted once via AppShell's `pwa` slot.
 *
 * Flush handler: drains the attest + log-deed outbox stores (lib/offline)
 * through /api/deeds; route handlers own quorum/mint, ops are idempotent.
 */
import { useEffect } from "react";
import { MeyButton } from "@meymatrix/ui";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { flushMeyHero } from "@/lib/offline";
import { SITE } from "@/lib/site";

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    // Kit registration waits for window `load`; when hydration lands after
    // `load` already fired (heavy stage), that listener never runs — the
    // deployed build then holds no worker (verified on prod 2026-12-17).
    // Register directly when the document is already complete (prod only;
    // dev keeps the kit's unregister-strays hygiene). Re-registering the
    // same script is idempotent.
    if (process.env.NODE_ENV === "production" && document.readyState === "complete") {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    registerMeyFlush(async () => flushMeyHero(getBrowserClient()));
    kickMeyFlush();
  }, []);

  return (
    <>
      {canInstall && (
        <div
          role="dialog"
          aria-label={`Install ${SITE.name}`}
          className="fixed inset-x-4 bottom-[calc(6rem+var(--mey-wallpaper-inset,0px))] z-[66] flex flex-wrap items-center gap-3 rounded border-2 p-4 sm:bottom-[calc(1rem+var(--mey-wallpaper-inset,0px))]"
          style={{ background: "var(--mey-surface, #ffffff)", color: "var(--mey-text, #1a0b0b)", borderColor: "var(--mey-line-strong, currentColor)", boxShadow: "var(--mey-shadow, 4px 4px 0 #1a0b0b)" }}
        >
          <p className="m-0 flex-[1_1_22rem] text-[0.88rem]">Carry {SITE.name} in your pocket — install the app.</p>
          <MeyButton size="sm" onClick={() => void install()}>
            Install app
          </MeyButton>
          <MeyButton size="sm" variant="ghost" onClick={dismissInstall}>
            Not now
          </MeyButton>
        </div>
      )}
      {updateAvailable && (
        <div
          role="dialog"
          aria-label="Update available"
          className="fixed inset-x-4 bottom-[calc(6rem+var(--mey-wallpaper-inset,0px))] z-[66] flex flex-wrap items-center gap-3 rounded border-2 p-4 sm:bottom-[calc(1rem+var(--mey-wallpaper-inset,0px))]"
          style={{ background: "var(--mey-surface, #ffffff)", color: "var(--mey-text, #1a0b0b)", borderColor: "var(--mey-line-strong, currentColor)", boxShadow: "var(--mey-shadow, 4px 4px 0 #1a0b0b)" }}
        >
          <p className="m-0 flex-[1_1_22rem] text-[0.88rem]">A fresher version awaits — reload to update.</p>
          <MeyButton size="sm" onClick={applyUpdate}>
            Update
          </MeyButton>
        </div>
      )}
    </>
  );
}
