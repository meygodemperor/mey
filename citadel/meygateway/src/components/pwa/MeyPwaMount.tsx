"use client";

/**
 * Headless PWA mount — registers the worker and renders install/update
 * banners. Mounted once via AppShell's `pwa` slot (and by the deck
 * shell, which runs outside the site shell).
 *
 * No synced stores: MeyGateway's only write is the interest signup,
 * which posts straight to Supabase (anon insert) — there is no local
 * truth to converge, so the flush reports zero by design.
 */
import { useEffect } from "react";
import { MeyButton } from "@meymatrix/ui";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { SITE } from "@/lib/site";

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    // Sole registration site is the kit: registerMeyServiceWorker handles
    // an already-complete document itself — no app-side copy.
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(async () => ({ pushed: 0, failed: 0, errors: [] }));
    kickMeyFlush();
  }, []);

  return (
    <>
      {canInstall && (
        <div
          role="dialog"
          aria-label={`Install ${SITE.name}`}
          className="fixed inset-x-4 bottom-[calc(6rem+var(--mey-wallpaper-inset,0px))] z-[66] flex flex-wrap items-center gap-3 border p-4 sm:bottom-[calc(1rem+var(--mey-wallpaper-inset,0px))]"
          style={{ background: "var(--mey-surface, #0e0b14)", color: "var(--mey-text, #f4f1ea)", borderColor: "var(--mey-line-strong, currentColor)", boxShadow: "var(--mey-shadow, 0 16px 48px rgba(0,0,0,0.5))" }}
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
          className="fixed inset-x-4 bottom-[calc(6rem+var(--mey-wallpaper-inset,0px))] z-[66] flex flex-wrap items-center gap-3 border p-4 sm:bottom-[calc(1rem+var(--mey-wallpaper-inset,0px))]"
          style={{ background: "var(--mey-surface, #0e0b14)", color: "var(--mey-text, #f4f1ea)", borderColor: "var(--mey-line-strong, currentColor)", boxShadow: "var(--mey-shadow, 0 16px 48px rgba(0,0,0,0.5))" }}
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
