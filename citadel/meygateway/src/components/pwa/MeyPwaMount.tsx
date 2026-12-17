"use client";

/**
 * Headless PWA mount — registers the worker and renders the kit
 * install/update prompt (MeyPwaPrompt, top-anchored). Mounted once via
 * AppShell's `pwa` slot (and by the deck shell, which runs outside the
 * site shell).
 *
 * No synced stores: MeyGateway's only write is the interest signup,
 * which posts straight to Supabase (anon insert) — there is no local
 * truth to converge, so the flush reports zero by design.
 */
import { useEffect } from "react";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { MeyPwaPrompt, registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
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
