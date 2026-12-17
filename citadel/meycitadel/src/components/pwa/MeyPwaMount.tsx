"use client";

/**
 * Headless PWA mount — registers the worker, arms the sync flush, and
 * renders the kit install/update prompt (MeyPwaPrompt, top-anchored
 * below safe-area + the axial nav; re-synced from templates/app).
 * Mounted once via AppShell's `pwa` slot.
 *
 * Flush handler: drains the journal + practice outboxes
 * (lib/offline) through their route handlers; ops are idempotent
 * server-side, so a retry can never double-apply.
 */
import { useEffect } from "react";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { MeyPwaPrompt, registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { flushMeyCitadel } from "@/lib/offline";
import { SITE } from "@/lib/site";

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(async () => flushMeyCitadel(getBrowserClient()));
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
