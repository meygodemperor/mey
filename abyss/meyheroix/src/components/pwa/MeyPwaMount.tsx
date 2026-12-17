"use client";

/**
 * Headless PWA mount — registers the worker, arms the outbox flush
 * (offline Support/Inspired/objective ops), and renders the kit
 * install/update prompt (MeyPwaPrompt, top-anchored).
 * Mounted once via AppShell's `pwa` slot.
 */
import { useEffect } from "react";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { MeyPwaPrompt, registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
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
