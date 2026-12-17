"use client";

import { useEffect } from "react";
import { MEY_SYNC_EVENT } from "@meymatrix/pwa/config";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { MeyPwaPrompt, registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { flushMeyChessGames, flushMeyChessMoves } from "@/lib/chess-db";
import { SITE } from "@/lib/site";

/**
 * Headless PWA mount — registers the worker, arms the sync flush (through
 * this app's own server routes; there is no login), and renders the kit
 * install/update prompt (MeyPwaPrompt, top-anchored). Lives in the root
 * layout so every page is covered.
 */
export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(async () => {
      const [games, moves] = await Promise.all([
        flushMeyChessGames().catch((err) => {
          console.error("[mey-pwa] games flush failed:", err);
          return { pushed: 0, failed: 1, errors: [String(err)] };
        }),
        flushMeyChessMoves().catch((err) => {
          console.error("[mey-pwa] moves flush failed:", err);
          return { pushed: 0, failed: 1, errors: [String(err)] };
        }),
      ]);
      const failed = games.failed + moves.failed;
      const errors = [...games.errors, ...moves.errors];
      if (failed > 0) console.error("[mey-pwa] flush errors:", errors);
      // Mirror may have moved — pages reload from it on this event.
      window.dispatchEvent(new Event(MEY_SYNC_EVENT));
      return { pushed: games.pushed + moves.pushed, failed, errors };
    });
    // A hard pull right away instead of waiting out the interval.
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
