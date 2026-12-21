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
import {
  kickMeyFlush,
  meyDeadLetterOps,
  meyReplayDeadLetters,
  registerMeyFlush,
  type MeyFlushFn,
  type MeySyncedStore,
} from "./sync";
import "./prompt.css";

export interface MeyPwaState {
  online: boolean;
  workerReady: boolean;
  canInstall: boolean;
  updateAvailable: boolean;
  /** Ops parked in the dead-letter store (server-refused) — surface this
   *  honestly; replay via `replayDeadLetters()` once the cause is fixed. */
  deadLetterCount: number;
}

interface BeforeInstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const INSTALL_DISMISSED_KEY = "mey-pwa-install-dismissed";
let deferredPrompt: BeforeInstallPrompt | null = null;
let promptListeners = 0;

/**
 * Module-scope capture: `beforeinstallprompt` can fire BEFORE React
 * hydrates a slow page, and an effect-attached listener alone misses
 * it forever (audit: banner never appeared in 3 prod visits). This
 * listener registers the moment the bundle evaluates, stores the
 * deferred event, and re-broadcasts so mounted hooks pick it up.
 */
const MEY_PROMPT_EVENT = "mey-beforeinstallprompt";
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPrompt;
    window.dispatchEvent(new Event(MEY_PROMPT_EVENT));
  });
}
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
  replayDeadLetters: () => Promise<void>;
} {
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  const [workerReady, setWorkerReady] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [deadLetterCount, setDeadLetterCount] = useState(0);

  const refreshDeadLetterCount = useCallback(async () => {
    try {
      const ops = await meyDeadLetterOps();
      setDeadLetterCount(ops.length);
    } catch {
      // Store unreadable — keep last known count.
    }
  }, []);

  const replayDeadLetters = useCallback(async () => {
    await meyReplayDeadLetters().catch(() => 0);
    await refreshDeadLetterCount();
    kickMeyFlush();
    // The kick's flush may re-dead-letter still-refused ops — recount after it lands.
    setTimeout(() => void refreshDeadLetterCount(), 2000);
  }, [refreshDeadLetterCount]);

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
    void refreshDeadLetterCount();
    const onOnline = () => {
      void refreshDeadLetterCount();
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
    } else if (deferredPrompt) {
      // Captured at module scope before this effect ever ran.
      setCanInstall(true);
    }
    const onPrompt = (event: Event) => {
      event.preventDefault();
      deferredPrompt = event as BeforeInstallPrompt;
      if (!localStorage.getItem(INSTALL_DISMISSED_KEY)) setCanInstall(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener(MEY_PROMPT_EVENT, onPrompt);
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
        window.removeEventListener(MEY_PROMPT_EVENT, onPrompt);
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
    // Let MeyPwaPrompt (and any opener-channel listener) learn the
    // outcome in this visit — the banner unmounts on accept, so it
    // cannot observe the flip itself.
    window.dispatchEvent(
      new CustomEvent("mey-install-outcome", { detail: { outcome } }),
    );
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

  return {
    online,
    workerReady,
    canInstall,
    updateAvailable,
    deadLetterCount,
    install,
    dismissInstall,
    applyUpdate,
    replayDeadLetters,
  };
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

/** Platform classes for install guidance when no deferred prompt exists. */
export type MeyInstallPlatform = "ios" | "ios-chrome" | "android" | "desktop";

/** Install intent: the URL says the visitor arrived to install
 * (`?install=1` or `#install`) — e.g. a tap on another app's store card.
 * Cross-origin install prompts can only fire on the target origin, so
 * the intent rides the URL and this prompt honours it on arrival. */
export function detectMeyInstallIntent(): boolean {
  try {
    if (new URLSearchParams(window.location.search).get("install") === "1") return true;
    return window.location.hash === "#install";
  } catch {
    return false;
  }
}

/** Coarse platform class from the UA — enough to pick honest guidance:
 * iOS (Safari vs Chrome lineage), Android Chromium, or desktop. */
export function detectMeyInstallPlatform(): MeyInstallPlatform {
  const ua = navigator.userAgent || "";
  const ios =
    /iPad|iPhone|iPod/.test(ua) ||
    (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS/.test(ua) ? "ios-chrome" : "ios";
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

const IOS_STEPS: Record<"ios" | "ios-chrome", string[]> = {
  ios: [
    "Tap the Share button in the toolbar",
    "Scroll and tap “Add to Home Screen”",
    "Tap “Add” — the app lands on your home screen",
  ],
  "ios-chrome": [
    "Tap the ⋯ (More) button",
    "Tap “Add to Home Screen”",
    "Tap “Add” — the app lands on your home screen",
  ],
};

/**
 * Kit-owned install/update banner — the single prompt UI every app mounts
 * (via its `MeyPwaMount`, which keeps worker registration + the sync flush
 * and delegates rendering here). Anchoring lives in `prompt.css`: fixed
 * away from the nav at either posture — top on mobile (nav is a bottom
 * dock there), bottom on desktop (nav rides the top) — so the banner
 * never covers the eye row at any width. Behaviours are the historical
 * ones: install fires
 * the deferred prompt, "Not now" dismisses for good, and an available
 * update applies itself (SKIP_WAITING posted automatically; the banner
 * shows only a spinner until the reload lands). Apps that must suppress a banner
 * gate the corresponding boolean before passing it in.
 *
 * Install intent (`?install=1` / `#install`): the banner shows
 * immediately even before `beforeinstallprompt` arrives — the Install
 * button fires the deferred prompt the moment it exists. On platforms
 * with no such API (iOS WebKit above all) the prompt becomes a guided
 * sheet instead: Share → Add to Home Screen steps, dismissible, and
 * the dismissal is remembered under the same key as the banner's.
 */
/** Validated `return` target for the opener channel: an https
 * meyempire.com origin or a localhost origin — never `*`. */
function parseMeyReturnTarget(): { url: string; origin: string } | null {
  try {
    const raw = new URLSearchParams(window.location.search).get("return");
    if (!raw) return null;
    const url = new URL(raw);
    const hostOk =
      url.hostname === "localhost" ||
      url.hostname === "127.0.0.1" ||
      url.hostname.endsWith(".meyempire.com");
    const protoOk = url.protocol === "https:" || url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (!hostOk || !protoOk) return null;
    return { url: url.toString(), origin: url.origin };
  } catch {
    return null;
  }
}

export type MeyInstallOutcome = "installed" | "dismissed" | "instructions";

export function MeyPwaPrompt({
  siteName,
  canInstall,
  updateAvailable,
  install,
  dismissInstall,
  applyUpdate,
}: MeyPwaPromptProps) {
  const [intent, setIntent] = useState(false);
  const [platform, setPlatform] = useState<MeyInstallPlatform>("desktop");
  const [intentDismissed, setIntentDismissed] = useState(false);
  const [outcome, setOutcome] = useState<MeyInstallOutcome | null>(null);
  const returnTargetRef = useRef<{ url: string; origin: string } | null>(null);

  // Explicit intent overrides any prior dismissal for this visit: the
  // visitor tapped Install somewhere and followed the hop here — a
  // fair "Not now" must be re-offered, then respected once clicked.
  useEffect(() => {
    setPlatform(detectMeyInstallPlatform());
    returnTargetRef.current = parseMeyReturnTarget();
    if (detectMeyInstallIntent()) setIntent(true);
  }, []);

  const reportedRef = useRef(false);
  const report = useCallback(
    (result: MeyInstallOutcome) => {
      if (reportedRef.current) return;
      reportedRef.current = true;
      setOutcome(result);
      const target = returnTargetRef.current;
      if (target && window.opener) {
        window.opener.postMessage(
          { type: "mey-install-result", app: siteName, outcome: result },
          target.origin,
        );
      }
    },
    [siteName],
  );

  // Native-prompt outcome (accepted/dismissed) arrives via the hook's
  // window event — the banner unmounts on accept before it can observe.
  useEffect(() => {
    const onOutcome = (event: Event) => {
      const detail = (event as CustomEvent<{ outcome?: string }>).detail;
      if (detail?.outcome === "accepted") report("installed");
      else if (detail?.outcome === "dismissed") report("dismissed");
    };
    window.addEventListener("mey-install-outcome", onOutcome);
    return () => window.removeEventListener("mey-install-outcome", onOutcome);
  }, [report]);

  // Updates apply themselves: the moment a fresher worker is waiting, hand
  // it control (SKIP_WAITING) and let controllerchange reload into it. The
  // banner only ever shows the spinner while that lands — no Update button
  // to babysit, and backgrounded tabs still get the silent handoff above.
  // Retried on an interval because `updatefound` can fire slightly before
  // the worker reaches `waiting`.
  useEffect(() => {
    if (!updateAvailable) return;
    applyUpdate();
    const timer = setInterval(applyUpdate, 1000);
    return () => clearInterval(timer);
  }, [updateAvailable, applyUpdate]);

  const dismissIntent = useCallback(() => {
    setIntentDismissed(true);
    try {
      localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
    } catch {
      // private mode — dismissal holds for this visit
    }
    report("dismissed");
  }, [report]);

  const iosSheet = platform === "ios" || platform === "ios-chrome";
  // The instructions outcome is reported AS the sheet shows — it must
  // not hide the sheet it describes (only installed/dismissed end it).
  const showIntentSheet =
    intent && !intentDismissed && !canInstall && (outcome === null || outcome === "instructions");
  const reportedInstructionsRef = useRef(false);
  useEffect(() => {
    if (showIntentSheet && iosSheet && !reportedInstructionsRef.current) {
      reportedInstructionsRef.current = true;
      report("instructions");
    }
  }, [showIntentSheet, iosSheet, report]);

  // Installed via the opener hop: offer the way back, auto-navigate
  // after a visible countdown so it never hijacks silently.
  const [countdown, setCountdown] = useState<number | null>(null);
  useEffect(() => {
    if (outcome !== "installed" || !returnTargetRef.current) return;
    setCountdown(2);
    const t1 = setTimeout(() => setCountdown(1), 700);
    const t2 = setTimeout(() => {
      window.location.href = returnTargetRef.current!.url;
    }, 1400);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [outcome]);

  const backBar = outcome !== null && outcome !== "instructions" && returnTargetRef.current && (
    <div
      role="dialog"
      aria-label="Back to the App Store"
      data-mey-pwa-prompt="back"
      className="mey-pwa-prompt"
    >
      <p className="mey-pwa-prompt__text">
        {outcome === "installed"
          ? `${siteName} is installing — back to the App Store${countdown !== null ? ` in ${countdown}…` : " now"}.`
          : outcome === "dismissed"
            ? `No install — back to the App Store when you're ready.`
            : `Follow the steps above to install, then head back to the App Store.`}
      </p>
      <button
        type="button"
        className="mey-pwa-prompt__btn"
        onClick={() => {
          window.location.href = returnTargetRef.current!.url;
        }}
      >
        Back to App Store
      </button>
    </div>
  );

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
            onClick={() => {
              report("dismissed");
              dismissInstall();
            }}
          >
            Not now
          </button>
        </div>
      )}
      {showIntentSheet && iosSheet && (
        <div
          role="dialog"
          aria-label={`Install ${siteName}`}
          data-mey-pwa-prompt="install-sheet"
          className="mey-pwa-prompt mey-pwa-prompt--sheet"
        >
          <p className="mey-pwa-prompt__text">
            Install {siteName} — on this device it takes three taps:
          </p>
          <ol className="mey-pwa-prompt__steps">
            {IOS_STEPS[platform as "ios" | "ios-chrome"].map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <button
            type="button"
            className="mey-pwa-prompt__btn mey-pwa-prompt__btn--ghost"
            onClick={dismissIntent}
          >
            Got it
          </button>
          {returnTargetRef.current && (
            <button
              type="button"
              className="mey-pwa-prompt__btn"
              onClick={() => {
                window.location.href = returnTargetRef.current!.url;
              }}
            >
              Back to App Store
            </button>
          )}
        </div>
      )}
      {showIntentSheet && !iosSheet && (
        <div
          role="dialog"
          aria-label={`Install ${siteName}`}
          data-mey-pwa-prompt="install-intent"
          className="mey-pwa-prompt"
        >
          <p className="mey-pwa-prompt__text">
            {platform === "android"
              ? `Install ${siteName}: open the ⋮ menu and tap “Install app” — or tap Install below.`
              : `Install ${siteName}: use the install icon at the right end of the address bar — or tap Install below.`}
          </p>
          <button type="button" className="mey-pwa-prompt__btn" onClick={() => void install()}>
            Install app
          </button>
          <button
            type="button"
            className="mey-pwa-prompt__btn mey-pwa-prompt__btn--ghost"
            onClick={dismissIntent}
          >
            Not now
          </button>
        </div>
      )}
      {backBar}
      {updateAvailable && (
        <div role="dialog" aria-label="Updating" data-mey-pwa-prompt="update" className="mey-pwa-prompt">
          <p className="mey-pwa-prompt__text">A fresher version awaits — updating…</p>
          <span className="mey-pwa-prompt__spinner" aria-hidden="true" />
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
