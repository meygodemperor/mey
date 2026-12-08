"use client";

import { useEffect } from "react";
import { MeyButton } from "@meymatrix/ui/button";
import { MEY_SYNC_EVENT } from "@meymatrix/pwa/config";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { MEY_GUARDED_PREFIXES } from "@/lib/pwa";
import { flushMeyChessGames, flushMeyChessMoves } from "@/lib/chess-db";

/**
 * Headless PWA mount — registers the worker, arms the sync flush, guards
 * cached routes offline, and renders the install + update banners. Lives
 * in the root layout so every page is covered.
 */
export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(async () => {
      const client = getBrowserClient();
      const [games, moves] = await Promise.all([
        flushMeyChessGames(client).catch((err) => {
          console.error("[mey-pwa] games flush failed:", err);
          return { pushed: 0, failed: 1, errors: [String(err)] };
        }),
        flushMeyChessMoves(client).catch((err) => {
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
    // Offline guard — cached routes need a local session, like the proxy.
    const guard = async () => {
      if (navigator.onLine) return;
      const path = window.location.pathname;
      const guarded = MEY_GUARDED_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`));
      if (!guarded) return;
      const { data } = await getBrowserClient().auth.getSession();
      if (!data.session) window.location.replace(`/login?next=${encodeURIComponent(path)}`);
    };
    void guard();
    window.addEventListener("offline", () => void guard());
  }, []);

  return (
    <>
      {canInstall && (
        <div
          role="dialog"
          aria-label="Install MeyChess"
          className="fixed inset-x-4 bottom-4 z-[66] flex flex-wrap items-center gap-3 rounded border-2 border-ch-ink bg-ch-panel p-4 text-ch-ink shadow-ch"
        >
          <p className="m-0 flex-[1_1_22rem] text-[0.88rem]">
            The board in your pocket — install MeyChess.
          </p>
          <MeyButton element="sun" size="sm" onClick={() => void install()}>
            Install app
          </MeyButton>
          <MeyButton element="sun" size="sm" variant="ghost" onClick={dismissInstall}>
            Not now
          </MeyButton>
        </div>
      )}
      {updateAvailable && (
        <div
          role="dialog"
          aria-label="Update available"
          className="fixed inset-x-4 bottom-4 z-[66] flex flex-wrap items-center gap-3 rounded border-2 border-ch-ink bg-ch-panel p-4 text-ch-ink shadow-ch"
        >
          <p className="m-0 flex-[1_1_22rem] text-[0.88rem]">A fresher board awaits — reload to update.</p>
          <MeyButton element="sun" size="sm" onClick={applyUpdate}>
            Update
          </MeyButton>
        </div>
      )}
    </>
  );
}
