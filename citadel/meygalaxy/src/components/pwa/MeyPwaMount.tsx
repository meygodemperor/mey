"use client";

/**
 * Headless PWA mount — registers the worker, arms the sync flush, and
 * renders the kit install/update prompt (MeyPwaPrompt, top-anchored).
 * Mounted once via AppShell's `pwa` slot.
 *
 * Flush handler: MeyGalaxy's synced stores (world/design mirrors +
 * outbox) live in src/lib/offline.ts; the flush pulls mirrors and pushes
 * queued ops through the /api routes.
 */
import { useEffect } from "react";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { MeyPwaPrompt, registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { SITE } from "@/lib/site";
import { flushMeyGalaxy } from "@/lib/offline";

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(async () => {
      try {
        return await flushMeyGalaxy(getBrowserClient());
      } catch {
        return { pushed: 0, failed: 0, errors: ["flush failed"] };
      }
    });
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
