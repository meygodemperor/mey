"use client";

import { useEffect } from "react";

export interface PwaRegisterProps {
  /** Path the worker is served from. Default "/sw.js". */
  swPath?: string;
  /** Registration scope. Default "/". */
  scope?: string;
  /** Called with any registration error (e.g. for logging). */
  onError?: (error: unknown) => void;
}

/**
 * PwaRegister — registers the service worker once the page has loaded.
 *
 * Render it once in the app's root layout. It is inert (renders nothing) and
 * silently no-ops where service workers are unavailable.
 */
export default function PwaRegister({ swPath = "/sw.js", scope = "/", onError }: PwaRegisterProps) {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    let cancelled = false;
    const register = () => {
      if (cancelled) return;
      navigator.serviceWorker.register(swPath, { scope }).catch((error) => {
        onError?.(error);
      });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", register);
    };
  }, [swPath, scope, onError]);

  return null;
}
