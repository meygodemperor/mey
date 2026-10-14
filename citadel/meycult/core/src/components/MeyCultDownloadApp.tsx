"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function detectBrowser(): "ios" | "android" | "desktop" {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua) && !("MSStream" in window)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

const INSTRUCTIONS: Record<"ios" | "android" | "desktop", string[]> = {
  ios: [
    "Tap the Share button in Safari's toolbar.",
    "Scroll and choose Add to Home Screen.",
    "Tap Add — MeyCult opens full-screen like an app.",
  ],
  android: [
    "Open the browser menu (⋮).",
    "Choose Install app or Add to Home screen.",
    "Confirm — MeyCult installs to your home screen.",
  ],
  desktop: [
    "Look for the install icon in the address bar, or open the browser menu.",
    "Choose Install MeyCult / Add to Home screen.",
    "Confirm — it opens in its own window from now on.",
  ],
};

/**
 * MeyCultDownloadApp — installs the PWA. Fires the native install prompt when
 * the browser offers one; otherwise opens a short, per-browser how-to.
 */
export default function MeyCultDownloadApp({
  label = "Download app",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [open, setOpen] = useState(false);
  const [browser, setBrowser] = useState<"ios" | "android" | "desktop">("desktop");

  useEffect(() => {
    setBrowser(detectBrowser());
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  async function onClick() {
    if (deferred) {
      await deferred.prompt();
      const choice = await deferred.userChoice;
      if (choice.outcome === "accepted") setDeferred(null);
      return;
    }
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className={`meycult-button meycult-button--ghost meycult-button--lg ${className}`}
      >
        {label}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Install MeyCult"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-white/15 bg-[#141003] p-6 text-left"
            style={{ boxShadow: "0 0 60px rgba(255,230,0,0.15)" }}
          >
            <p
              className="text-[10px] font-bold uppercase tracking-[0.25em] text-accent"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              Install MeyCult
            </p>
            <h3
              className="mt-2 text-xl text-white"
              style={{ fontFamily: "var(--font-heading)" }}
            >
              Add it to your device
            </h3>
            <p className="mt-1 text-xs text-accent">
              Install it and earn +222 of your cult's coin at launch.
            </p>
            <ol className="mt-4 flex flex-col gap-2">
              {INSTRUCTIONS[browser].map((step, i) => (
                <li key={step} className="flex gap-3 text-sm text-text-muted">
                  <span className="text-accent" style={{ fontFamily: "var(--font-mono)" }}>
                    {i + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="meycult-button meycult-button--accent meycult-button--sm mt-5"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
