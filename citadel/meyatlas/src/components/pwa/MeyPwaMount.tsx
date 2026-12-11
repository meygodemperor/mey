"use client";

/**
 * Headless PWA mount — registers the worker, arms the trips/stops/
 * expenses sync flush, subscribes to live tables, and renders
 * install/update banners. Mounted once via AppShell's `pwa` slot.
 */
import { useEffect } from "react";
import { MeyButton } from "@meymatrix/ui";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { flushAtlas, subscribeAtlasLive } from "@/lib/atlas-db";
import { SITE } from "@/lib/site";

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    let client: ReturnType<typeof getBrowserClient> | null = null;
    try {
      client = getBrowserClient();
    } catch {
      client = null;
    }
    registerMeyFlush(async () => {
      if (!client) return { pushed: 0, failed: 0, errors: [] };
      try {
        return await flushAtlas(client);
      } catch {
        return { pushed: 0, failed: 1, errors: ["Sync unavailable."] };
      }
    });
    kickMeyFlush();
    if (!client) return;
    return subscribeAtlasLive(client, () => {});
  }, []);

  return (
    <>
      {canInstall && (
        <div
          role="dialog"
          aria-label={`Install ${SITE.name}`}
          className="fixed inset-x-4 [bottom:calc(1rem+var(--mey-wallpaper-inset,0px))] z-[66] flex flex-wrap items-center gap-3 rounded-sm border-2 p-4"
          style={{ background: "var(--mey-surface, #fdf8ea)", color: "var(--mey-text, #12333a)", borderColor: "var(--mey-line-strong, currentColor)", boxShadow: "var(--mey-shadow, 4px 4px 0 #12333a)" }}
        >
          <p className="m-0 flex-[1_1_22rem] text-[0.88rem]">Take the chart offline — install {SITE.name}.</p>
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
          className="fixed inset-x-4 [bottom:calc(1rem+var(--mey-wallpaper-inset,0px))] z-[66] flex flex-wrap items-center gap-3 rounded-sm border-2 p-4"
          style={{ background: "var(--mey-surface, #fdf8ea)", color: "var(--mey-text, #12333a)", borderColor: "var(--mey-line-strong, currentColor)", boxShadow: "var(--mey-shadow, 4px 4px 0 #12333a)" }}
        >
          <p className="m-0 flex-[1_1_22rem] text-[0.88rem]">A fresher chart awaits — reload to update.</p>
          <MeyButton size="sm" onClick={applyUpdate}>
            Update
          </MeyButton>
        </div>
      )}
    </>
  );
}
