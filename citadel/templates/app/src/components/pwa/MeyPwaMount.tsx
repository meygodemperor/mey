"use client";

/**
 * Headless PWA mount — registers the worker, arms the sync flush, and
 * renders the kit install/update prompt (MeyPwaPrompt, top-anchored).
 * Mounted once via AppShell's `pwa` slot.
 *
 * Flush handler: when the app declares synced stores with
 * `createMeySyncedStore` (see meychess `lib/chess-db.ts` for the pattern),
 * wire per-store push/pull here; until then it reports zero pushed/failed.
 *
 * Offline queue law (kit `meyFlushOutbox` enforces it for synced stores;
 * hand-rolled fetch queues in app code must follow it too): queue ONLY
 * on a network failure (`TypeError`, `navigator.onLine === false`, a
 * 5xx/abort — see kit `meyIsNetworkFailure`), NEVER on a refusal the
 * server answered (4xx, Postgrest error, validation throw). Refused ops
 * go to the kit dead-letter store (`meyDeadLetterOps`, replay via
 * `meyReplayDeadLetters` after fixing the cause) — a board that badges
 * every refused op as pending forever is the anti-pattern this replaces.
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
      canInstall={canInstall}
      updateAvailable={updateAvailable}
      install={install}
      dismissInstall={dismissInstall}
      applyUpdate={applyUpdate}
    />
  );
}
