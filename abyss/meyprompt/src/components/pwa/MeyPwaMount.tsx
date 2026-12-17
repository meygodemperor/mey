"use client";

/**
 * Headless PWA mount — registers the worker, arms the sync flush, and
 * renders the kit install/update prompt (MeyPwaPrompt, top-anchored).
 * Mounted once via AppShell's `pwa` slot.
 *
 * No synced stores yet: the flush handler is a no-op until the app declares
 * stores with `createMeySyncedStore` (see meychess `lib/chess-db.ts` for the
 * pattern) and wires per-store push/pull here.
 *
 * The install banner stays deliberately suppressed in this app
 * (historically `{false && canInstall}`); gate it back on by passing
 * `canInstall` through.
 */
import { useEffect } from "react";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { MeyPwaPrompt, registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { SITE } from "@/lib/site";

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(async () => ({ pushed: 0, failed: 0, errors: [] }));
    kickMeyFlush();
  }, []);

  return (
    <MeyPwaPrompt
      siteName={SITE.name}
      canInstall={false && canInstall}
      updateAvailable={updateAvailable}
      install={install}
      dismissInstall={dismissInstall}
      applyUpdate={applyUpdate}
    />
  );
}
