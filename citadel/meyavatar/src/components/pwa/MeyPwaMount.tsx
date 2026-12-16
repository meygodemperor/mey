/**
 * Headless PWA mount — registers the worker, arms the sync flush, guards
 * cached seats offline, and renders the install + update banners. Lives in
 * the root layout so every page is covered.
 */
"use client";

import { useEffect } from "react";
import { MeyButton } from "@meymatrix/ui";
import { MEY_SYNC_EVENT } from "@meymatrix/pwa/config";
import { kickMeyFlush, registerMeyFlush } from "@meymatrix/pwa/sync";
import { registerMeyServiceWorker, useMeyPwa } from "@meymatrix/pwa/react";
import { getBrowserClient } from "@meymatrix/supabase/client";
import { subscribeTableChanges } from "@meymatrix/supabase/realtime";
import { MEY_GUARDED_PREFIXES } from "@/lib/pwa";
import { flushMeySeatState } from "@/lib/seat-state";
import { flushMeyEnlightenJournals } from "@/lib/enlighten";
import { flushMeyMandalas } from "@/lib/mandala";
import {
  flushMeyTranscend,
  flushMeyTranscendConfig,
  flushMeyTranscendReadConfig,
  flushMeyTranscendReadSets,
  flushMeyTranscendSets,
} from "@/lib/transcend";
import {
  ensureMeyQuestSeeds,
  flushMeyQuestAwards,
  flushMeyQuests,
  subscribeMeyQuestEvaluationTriggers,
} from "@/lib/quests";
import { ensureMeyManifestSeeds, flushMeyManifestations } from "@/lib/manifest";

function guardedFlush(
  label: string,
  run: (client: ReturnType<typeof getBrowserClient>) => Promise<{ pushed: number; failed: number; errors: string[] }>,
  client: ReturnType<typeof getBrowserClient>,
) {
  return run(client).catch((err) => {
    console.error(`[mey-pwa] ${label} flush failed:`, err);
    return { pushed: 0, failed: 1, errors: [String(err)] };
  });
}

export default function MeyPwaMount() {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();

  useEffect(() => {
    // Dev hygiene beyond the kit's unregister: drop any mey-* shell caches
    // a stray worker left behind, so live reload never serves stale assets.
    if (process.env.NODE_ENV !== "production" && "caches" in window) {
      void caches
        .keys()
        .then((keys) =>
          Promise.all(keys.filter((key) => key.startsWith("mey-")).map((key) => caches.delete(key))),
        )
        .catch(() => {});
    }
    // Dev phone PWA suspends in the background and its HMR socket dies
    // with it; on resume (or bfcache restore) reload fresh rather than
    // trusting a wedged client shell. Production is untouched.
    let devHiddenAt = 0;
    const onDevVisibility = () => {
      if (document.visibilityState === "hidden") {
        devHiddenAt = Date.now();
      } else if (devHiddenAt > 0 && Date.now() - devHiddenAt > 15000) {
        window.location.reload();
      }
    };
    const onDevPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    if (process.env.NODE_ENV !== "production") {
      document.addEventListener("visibilitychange", onDevVisibility);
      window.addEventListener("pageshow", onDevPageShow);
    }
    registerMeyServiceWorker("/sw.js");
    registerMeyFlush(async () => {
      const client = getBrowserClient();
      const [seat, journal, mandala, board, sets, config, readSets, readConfig, quests, questAwards, manifestations] = await Promise.all([
        guardedFlush("seat-state", flushMeySeatState, client),
        guardedFlush("journal", flushMeyEnlightenJournals, client),
        guardedFlush("mandala", flushMeyMandalas, client),
        guardedFlush("transcend", flushMeyTranscend, client),
        guardedFlush("transcend-exercise", flushMeyTranscendSets, client),
        guardedFlush("transcend-exercise-config", flushMeyTranscendConfig, client),
        guardedFlush("transcend-read", flushMeyTranscendReadSets, client),
        guardedFlush("transcend-read-config", flushMeyTranscendReadConfig, client),
        guardedFlush("quests", flushMeyQuests, client),
        guardedFlush("quest-awards", flushMeyQuestAwards, client),
        guardedFlush("manifestations", flushMeyManifestations, client),
      ]);
      const failed =
        seat.failed + journal.failed + mandala.failed + board.failed + sets.failed + config.failed + readSets.failed + readConfig.failed +
        quests.failed + questAwards.failed + manifestations.failed;
      const errors = [
        ...seat.errors,
        ...journal.errors,
        ...mandala.errors,
        ...board.errors,
        ...sets.errors,
        ...config.errors,
        ...readSets.errors,
        ...readConfig.errors,
        ...quests.errors,
        ...questAwards.errors,
        ...manifestations.errors,
      ];
      if (failed > 0) console.error("[mey-pwa] flush errors:", errors);
      // Mirror may have moved — pages reload from it on this event.
      window.dispatchEvent(new Event(MEY_SYNC_EVENT));
      return {
        pushed:
          seat.pushed +
          journal.pushed +
          mandala.pushed +
          board.pushed +
          sets.pushed +
          config.pushed +
          readSets.pushed +
          readConfig.pushed +
          quests.pushed +
          questAwards.pushed +
          manifestations.pushed,
        failed,
        errors,
      };
    });
    // Hard refresh pulls immediately instead of waiting out the interval.
    kickMeyFlush();
    // Seed quests + manifestations once (fixed ids, progress-preserving),
    // then converge cloud quest scripts after any quest-relevant local write.
    void Promise.all([ensureMeyQuestSeeds(), ensureMeyManifestSeeds()]).catch((err) =>
      console.error("[mey-pwa] seed ensure failed:", err),
    );
    const unsubscribeQuestTriggers = subscribeMeyQuestEvaluationTriggers();
    // Realtime pull for the quest tables — server-side changes (MCP writes,
    // renames, evaluator awards) converge long-lived surfaces like the
    // wallpaper mandala, whose flush timers may be throttled. Debounced
    // into the same flush the interval/foreground triggers already run.
    let pullTimer: ReturnType<typeof setTimeout> | null = null;
    const pullOnRemoteChange = () => {
      if (pullTimer) clearTimeout(pullTimer);
      pullTimer = setTimeout(() => kickMeyFlush(), 1000);
    };
    const realtimeClient = getBrowserClient();
    const unsubscribeRealtime = [
      "meyavatar_quests",
      "meyavatar_quest_awards",
      "meyavatar_manifestations",
    ].map((table) =>
      subscribeTableChanges(realtimeClient, { table, onEvent: () => pullOnRemoteChange() }),
    );
    // Offline guard — the worker serves cached seats with no server to ask,
    // so a missing local session bounces to login like the proxy would.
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
    return () => {
      unsubscribeQuestTriggers();
      document.removeEventListener("visibilitychange", onDevVisibility);
      window.removeEventListener("pageshow", onDevPageShow);
      if (pullTimer) clearTimeout(pullTimer);
      for (const unsubscribe of unsubscribeRealtime) unsubscribe();
    };
  }, []);

  return (
    <>
      {canInstall && (
        <div
          role="dialog"
          aria-label="Install MeyAvatar"
          className="fixed inset-x-4 [bottom:calc(1rem+var(--mey-wallpaper-inset,0px))] z-[66] flex flex-wrap items-center gap-3 rounded border-2 border-av-ink bg-white p-4 shadow-aw"
        >
          <p className="m-0 flex-[1_1_22rem] text-[0.88rem]">
            Carry the festival in your pocket — install MeyAvatar.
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
          className="fixed inset-x-4 [bottom:calc(1rem+var(--mey-wallpaper-inset,0px))] z-[66] flex flex-wrap items-center gap-3 rounded border-2 border-av-ink bg-white p-4 shadow-aw"
        >
          <p className="m-0 flex-[1_1_22rem] text-[0.88rem]">A fresher festival awaits — reload to update.</p>
          <MeyButton element="sun" size="sm" onClick={applyUpdate}>
            Update
          </MeyButton>
        </div>
      )}
    </>
  );
}
