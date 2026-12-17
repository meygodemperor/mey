"use client";

/**
 * Headless PWA mount — registers the worker, arms the sync flush, and
 * renders the kit install/update prompt (MeyPwaPrompt, top-anchored
 * below safe-area + the axial nav zone; never a local bottom banner).
 * Mounted once via AppShell's `pwa` slot.
 *
 * Flush: incident mirror pull (anon-readable board) + public-report
 * outbox push through POST /api/reports (see lib/offline.ts).
 */
import { useEffect } from "react";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { MeyPwaPrompt, registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { SITE } from "@/lib/site";
import { flushMeySaviour } from "@/lib/offline";
import type { Incident } from "@/lib/board-types";

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(async () =>
      flushMeySaviour(async () => {
        const client = getBrowserClient();
        const { data, error } = await client
          .from("meysaviour_incidents")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100);
        if (error) throw error;
        return (data ?? []) as Incident[];
      }),
    );
    kickMeyFlush();
  }, []);

  return (
    <MeyPwaPrompt
      siteName={SITE.name}
      canInstall={canInstall}
      updateAvailable={updateAvailable}
      install={install}
      dismissInstall={dismissInstall}
      applyUpdate={applyUpdate}
    />
  );
}
