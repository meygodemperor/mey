"use client";

/**
 * Headless PWA mount — registers the worker, arms the outbox flush
 * (offline Support/Inspired/objective ops), renders install/update banners.
 * Mounted once via AppShell's `pwa` slot.
 */
import { useEffect } from "react";
import { MeyButton } from "@meymatrix/ui";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { SITE } from "@/lib/site";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { flushMeyHeroix } from "@/lib/offline";

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(async () => {
      const client = getBrowserClient();
      const { data } = await client.auth.getUser();
      if (!data.user) return { pushed: 0, failed: 0, errors: [] };
      return flushMeyHeroix(client);
    });
    kickMeyFlush();
  }, []);

  return (
    <>
      {canInstall && (
        <div
          role="dialog"
          aria-label={`Install ${SITE.name}`}
          className="fixed inset-x-4 z-[66] flex flex-wrap items-center gap-3 rounded-2xl border-2 p-4"
          style={{ bottom: "calc(5.5rem + var(--mey-wallpaper-inset,0px))", background: "var(--mey-surface, #140609)", color: "var(--mey-text, #fff8ec)", borderColor: "var(--mey-line-strong, currentColor)", boxShadow: "var(--mey-shadow, 4px 4px 0 #140609)" }}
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
          className="fixed inset-x-4 z-[66] flex flex-wrap items-center gap-3 rounded-2xl border-2 p-4"
          style={{ bottom: "calc(5.5rem + var(--mey-wallpaper-inset,0px))", background: "var(--mey-surface, #140609)", color: "var(--mey-text, #fff8ec)", borderColor: "var(--mey-line-strong, currentColor)", boxShadow: "var(--mey-shadow, 4px 4px 0 #140609)" }}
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
