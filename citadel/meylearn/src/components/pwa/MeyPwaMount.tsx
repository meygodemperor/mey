"use client";

/**
 * Headless PWA mount — registers the worker, arms the sync flush, and
 * renders install/update banners. Mounted once via AppShell's `pwa` slot.
 *
 * No synced stores yet: the flush handler is a no-op until the app declares
 * stores with `createMeySyncedStore` (see meychess `lib/chess-db.ts` for the
 * pattern) and wires per-store push/pull here.
 */
import { useEffect } from "react";
import { MeyButton } from "@meymatrix/ui";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { SITE } from "@/lib/site";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { flushMeyLearn } from "@/lib/offline";

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(async () => {
      const client = getBrowserClient();
      const { data } = await client.auth.getUser();
      if (!data.user) return { pushed: 0, failed: 0, errors: [] };
      return flushMeyLearn(client);
    });
    kickMeyFlush();
  }, []);

  return (
    <>
      {canInstall && (
        <div
          role="dialog"
          aria-label={`Install ${SITE.name}`}
          className="fixed inset-x-4 [bottom:calc(1rem+var(--mey-wallpaper-inset,0px))] z-[66] flex flex-wrap items-center gap-3 rounded border-2 p-4"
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
          className="fixed inset-x-4 [bottom:calc(1rem+var(--mey-wallpaper-inset,0px))] z-[66] flex flex-wrap items-center gap-3 rounded border-2 p-4"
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
