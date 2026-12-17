"use client";

/**
 * Headless PWA mount — registers the worker, arms the sync flush, and
 * renders the kit install/update prompt (MeyPwaPrompt, top-anchored).
 * Mounted once via AppShell's `pwa` slot.
 *
 * Flush handler: MeyParadise declares synced stores in lib/offline
 * (readings + task ticks); the flush replays them through the route
 * handlers. The install/update prompt is the kit's top-anchored
 * MeyPwaPrompt (below safe-area + axial nav) — never bottom-anchored.
 */
import { useEffect } from "react";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { MeyPwaPrompt, registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { SITE } from "@/lib/site";
import { flushMeyParadise } from "@/lib/offline";

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(flushMeyParadise);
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
