/**
 * Headless PWA wiring — one hook for the app shell. Registration is
 * production-only (a worker caching dev assets is a footgun); everything
 * else degrades to no-ops where workers are unavailable.
 */
"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  MEY_DEV_BOOT_DELAY_MS,
  MEY_FLUSH_MESSAGE,
  MEY_ONLINE_PROBE_MS,
  MEY_ONLINE_PROBE_TIMEOUT_MS,
  MEY_SW_UPDATE_MS,
  meyIsDevTier,
} from "./config";
import { kickMeyFlush, registerMeyFlush, type MeyFlushFn, type MeySyncedStore } from "./sync";
import "./prompt.css";

export interface MeyPwaState {
  online: boolean;
  workerReady: boolean;
  canInstall: boolean;
  updateAvailable: boolean;
}

interface BeforeInstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const INSTALL_DISMISSED_KEY = "mey-pwa-install-dismissed";
let deferredPrompt: BeforeInstallPrompt | null = null;
let promptListeners = 0;
/** Dev-tier hygiene sweep — once per page load, at idle (see below). */
let devSweepDone = false;
/** Flush-message listener — installed once however often apps re-mount. */
let swMessageListenerInstalled = false;

/** Boot work at idle on the dev tier — keeps first paint and route
 *  compilation ahead of sweeps/probes on cold Pi nodes. Client-only. */
function meyBootIdle(fn: () => void): void {
  const ric = (
    window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }
  ).requestIdleCallback;
  if (ric) ric.call(window, fn, { timeout: MEY_DEV_BOOT_DELAY_MS });
  else setTimeout(fn, MEY_DEV_BOOT_DELAY_MS);
}

export function registerMeyServiceWorker(swUrl = "/sw.js"): void {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;
  if (meyIsDevTier()) {
    // Dev hygiene: this origin must never hold a worker. Clear strays left
    // by older sessions so nothing half-cached answers for the page — once
    // per load and at idle, never on the boot path. Covers `dev.*` hosts
    // serving a production build as well as local `next dev`.
    if (!devSweepDone) {
      devSweepDone = true;
      meyBootIdle(() => {
        void navigator.serviceWorker
          .getRegistrations()
          .then((regs) => {
            for (const reg of regs) void reg.unregister();
          })
          .catch(() => {});
      });
    }
    return;
  }
  // Hydration can land AFTER `load` already fired (heavy stage) — a bare
  // load listener would then never run and the build holds no worker.
  // Register immediately when the document is already complete, else
  // wait for load. This kit function is the sole registration site;
  // apps must not copy a readyState fallback of their own.
  const register = () => {
    void navigator.serviceWorker.register(swUrl).catch(() => {});
    void import("./sync").then(({ requestMeyBackgroundSync }) => requestMeyBackgroundSync());
  };
  if (document.readyState === "complete") {
    register();
  } else {
    window.addEventListener("load", register, { once: true });
  }
  if (!swMessageListenerInstalled) {
    swMessageListenerInstalled = true;
    navigator.serviceWorker.addEventListener("message", (event) => {
      if (event.data === MEY_FLUSH_MESSAGE) window.dispatchEvent(new Event("mey-flush"));
    });
  }
}

/**
 * Active connectivity probe — `navigator.onLine` lies on some platforms (stuck
 * false behind VPNs, stuck true with a dead uplink). A cache-busted,
 * no-store fetch bypasses the worker cache, so only a real round trip passes.
 */
export async function probeMeyOnline(): Promise<boolean> {
  // Dev tier: no worker caches the probe URL and no real uplink verdict is
  // worth a boot-time round trip — trust the platform flag.
  if (meyIsDevTier()) return typeof navigator === "undefined" ? true : navigator.onLine;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), MEY_ONLINE_PROBE_TIMEOUT_MS);
    const res = await fetch(`/icons/icon-192.png?mey-ping=${Date.now()}`, {
      cache: "no-store",
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
}

export function useMeyPwa(): MeyPwaState & {
  install: () => Promise<void>;
  dismissInstall: () => void;
  applyUpdate: () => void;
} {
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [workerReady, setWorkerReady] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    let alive = true;
    const confirm = (value: boolean) => {
      if (alive) setOnline(value);
    };
    // Dev tier skips the probe entirely (see probeMeyOnline): no fetch on
    // the boot path, and the worker surface below never arms — there is
    // no worker on `dev.*` hosts to poll for updates.
    const devTier = meyIsDevTier();
    // Trust "offline" instantly; confirm "online" with a real round trip.
    const onOnline = () => {
      if (devTier) confirm(true);
      else void probeMeyOnline().then(confirm);
    };
    const onOffline = () => confirm(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    // Correct any stuck initial state, then keep correcting drift. Hidden
    // tabs skip ticks — foregrounding re-probes via the online path anyway.
    if (!devTier) void probeMeyOnline().then(confirm);
    const timer = devTier
      ? null
      : setInterval(() => {
          if (document.visibilityState === "visible") void probeMeyOnline().then(confirm);
        }, MEY_ONLINE_PROBE_MS);
    if (typeof localStorage !== "undefined" && localStorage.getItem(INSTALL_DISMISSED_KEY)) {
      setCanInstall(false);
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      deferredPrompt = event as BeforeInstallPrompt;
      if (!localStorage.getItem(INSTALL_DISMISSED_KEY)) setCanInstall(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    promptListeners += 1;
    if (!devTier && "serviceWorker" in navigator) {
      void navigator.serviceWorker.ready.then(() => setWorkerReady(true)).catch(() => {});
      void navigator.serviceWorker.getRegistration().then((reg) => {
        // updatefound may already have fired before we listened.
        if (reg?.waiting) setUpdateAvailable(true);
        reg?.addEventListener("updatefound", () => setUpdateAvailable(true));
      });
      // A new worker taking control means fresh code is live — reload into it.
      // Outbox and mirrors live in IndexedDB, so nothing synced is lost.
      const onControllerChange = () => window.location.reload();
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
      // Silent handoff while backgrounded (mobile PWA has no refresh gesture);
      // foregrounding checks for updates even without a navigation.
      const wakeWaiting = () => {
        void navigator.serviceWorker.getRegistration().then((reg) => {
          reg?.waiting?.postMessage({ type: "SKIP_WAITING" });
        });
      };
      const checkForUpdate = () => {
        void navigator.serviceWorker.getRegistration().then((reg) => void reg?.update());
      };
      const onVisibility = () => {
        if (document.visibilityState === "hidden") wakeWaiting();
        else checkForUpdate();
      };
      document.addEventListener("visibilitychange", onVisibility);
      const updateTimer = setInterval(checkForUpdate, MEY_SW_UPDATE_MS);
      return () => {
        alive = false;
        if (timer) clearInterval(timer);
        clearInterval(updateTimer);
        window.removeEventListener("online", onOnline);
        window.removeEventListener("offline", onOffline);
        window.removeEventListener("beforeinstallprompt", onPrompt);
        document.removeEventListener("visibilitychange", onVisibility);
        navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
        promptListeners -= 1;
      };
    }
    return () => {
      alive = false;
      if (timer) clearInterval(timer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      promptListeners -= 1;
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") setCanInstall(false);
    deferredPrompt = null;
  }, []);

  const dismissInstall = useCallback(() => {
    localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
    setCanInstall(false);
  }, []);

  const applyUpdate = useCallback(() => {
    void navigator.serviceWorker?.getRegistration().then((reg) => {
      reg?.waiting?.postMessage({ type: "SKIP_WAITING" });
    });
  }, []);

  return { online, workerReady, canInstall, updateAvailable, install, dismissInstall, applyUpdate };
}

/** Props for {@link MeyPwaPrompt} — the prompt half of `useMeyPwa()` + the app name. */
export interface MeyPwaPromptProps {
  /** Display name in the install copy ("Carry MeyHero in your pocket…"). */
  siteName: string;
  canInstall: boolean;
  updateAvailable: boolean;
  install: () => void | Promise<void>;
  dismissInstall: () => void;
  applyUpdate: () => void;
}

/**
 * Kit-owned install/update banner — the single prompt UI every app mounts
 * (via its `MeyPwaMount`, which keeps worker registration + the sync flush
 * and delegates rendering here). Anchoring lives in `prompt.css`: fixed at
 * the top of the viewport — safe-area only on mobile (the axial nav is a
 * bottom dock there), below the `--mey-axial-nav-top-height` zone on
 * desktop (the axial bar rides the top) — so the banner never covers the
 * eye row at any width. Behaviours are the historical ones: install fires
 * the deferred prompt, "Not now" dismisses for good, update posts
 * SKIP_WAITING to the waiting worker. Apps that must suppress a banner
 * gate the corresponding boolean before passing it in.
 */
export function MeyPwaPrompt({
  siteName,
  canInstall,
  updateAvailable,
  install,
  dismissInstall,
  applyUpdate,
}: MeyPwaPromptProps) {
  return (
    <>
      {canInstall && (
        <div
          role="dialog"
          aria-label={`Install ${siteName}`}
          data-mey-pwa-prompt="install"
          className="mey-pwa-prompt"
        >
          <p className="mey-pwa-prompt__text">
            Carry {siteName} in your pocket — install the app.
          </p>
          <button type="button" className="mey-pwa-prompt__btn" onClick={() => void install()}>
            Install app
          </button>
          <button
            type="button"
            className="mey-pwa-prompt__btn mey-pwa-prompt__btn--ghost"
            onClick={dismissInstall}
          >
            Not now
          </button>
        </div>
      )}
      {updateAvailable && (
        <div role="dialog" aria-label="Update available" data-mey-pwa-prompt="update" className="mey-pwa-prompt">
          <p className="mey-pwa-prompt__text">A fresher version awaits — reload to update.</p>
          <button type="button" className="mey-pwa-prompt__btn" onClick={applyUpdate}>
            Update
          </button>
        </div>
      )}
    </>
  );
}

/** Props for {@link MeyPwaMount} — the kit mount for apps that don't keep
 *  their own: worker registration + flush arming + the prompt banner. */
export interface MeyPwaMountProps {
  /** Display name in the install copy — same text `MeyPwaPrompt` takes. */
  siteName: string;
  /** The app's flush (push + pull over its stores), registered once. */
  flush?: MeyFlushFn;
  swUrl?: string;
  /** Kick a flush on mount. Default true; the kit defers the kick to idle
   *  on the dev tier and runs it immediately in production. */
  kickOnMount?: boolean;
}

/**
 * Kit-owned PWA mount — registers the worker, arms the flush scheduler,
 * optionally kicks a first flush, and renders `MeyPwaPrompt`. Existing
 * app-level mounts keep working unchanged: the dev-tier fast paths live
 * inside `registerMeyServiceWorker` / `registerMeyFlush` / `kickMeyFlush`
 * / `useMeyPwa`, so a hand-rolled mount gets them for free.
 */
export function MeyPwaMount({ siteName, flush, swUrl = "/sw.js", kickOnMount = true }: MeyPwaMountProps) {
  const { canInstall, updateAvailable, install, dismissInstall, applyUpdate } = useMeyPwa();
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => {
    registerMeyServiceWorker(swUrl);
    const fn = flushRef.current;
    if (fn) registerMeyFlush(fn);
    if (kickOnMount) kickMeyFlush();
    // Mount-only: swUrl/kickOnMount are mount-time choices, flush identity
    // rides the ref so inline handlers never re-arm per render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <MeyPwaPrompt
      siteName={siteName}
      canInstall={canInstall}
      updateAvailable={updateAvailable}
      install={install}
      dismissInstall={dismissInstall}
      applyUpdate={applyUpdate}
    />
  );
}

/**
 * Live rows for a synced store. `null` while the mirror loads (render a
 * skeleton), an array afterwards — including on remount, where the snapshot
 * serves stored rows on first render instead of flashing defaults. Server
 * renders `null`; hydration settles to the snapshot without a second fetch.
 */
export function useMeyStoreRows<Row extends { id: string; updated_at: string }>(
  store: MeySyncedStore<Row>,
): Row[] | null {
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => null,
  );
  useEffect(() => {
    void store.prime().catch(() => {});
  }, [store]);
  return snapshot;
}

/**
 * Live single row: the row, `null` when confirmed absent, `undefined` while
 * the mirror loads.
 */
export function useMeyStoreRow<Row extends { id: string; updated_at: string }>(
  store: MeySyncedStore<Row>,
  id: string,
): Row | null | undefined {
  const rows = useMeyStoreRows(store);
  if (rows === null) return undefined;
  return (rows.find((row) => row.id === id) ?? null) as Row | null;
}
