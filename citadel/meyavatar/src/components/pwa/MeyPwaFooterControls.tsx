/**
 * Footer PWA controls — the persistent install button and the push opt-in.
 * Both render only when they can act (installable, signed in).
 */
"use client";

import { useEffect, useState } from "react";
import {
  getMeyPushSubscription,
  saveMeyPushSubscription,
  subscribeMeyPush,
  unsubscribeMeyPush,
} from "@meymatrix/pwa/push/client";
import { useMeyPwa } from "@meymatrix/pwa/react";
import { getBrowserClient } from "@meymatrix/supabase/client";

type PushState = "hidden" | "off" | "on" | "blocked" | "busy";

export default function MeyPwaFooterControls() {
  const { canInstall, install } = useMeyPwa();
  const [push, setPush] = useState<PushState>("hidden");
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data } = await getBrowserClient().auth.getSession();
      if (!alive || !data.session?.user) return;
      setUserId(data.session.user.id);
      if (!("Notification" in window)) return;
      if (Notification.permission === "denied") {
        setPush("blocked");
        return;
      }
      const existing = await getMeyPushSubscription().catch(() => null);
      if (alive) setPush(existing ? "on" : "off");
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function enablePush() {
    const key = process.env.NEXT_PUBLIC_MEY_PUSH_VAPID_PUBLIC;
    if (!key || !userId) return;
    setPush("busy");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPush("blocked");
        return;
      }
      const sub = await subscribeMeyPush(key);
      await saveMeyPushSubscription(getBrowserClient(), userId, sub);
      setPush("on");
      // Proof it works — best effort.
      await fetch("/api/push/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "MeyAvatar", body: "Push is on — the seats can reach you." }),
      }).catch(() => {});
    } catch {
      setPush("off");
    }
  }

  async function disablePush() {
    if (!userId) return;
    setPush("busy");
    try {
      await unsubscribeMeyPush(getBrowserClient(), userId);
    } finally {
      setPush("off");
    }
  }

  if (!canInstall && push === "hidden") return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">
      {canInstall && (
        <button
          type="button"
          onClick={() => void install()}
          className="cursor-pointer bg-transparent p-0 text-[0.88rem] text-[color-mix(in_srgb,var(--color-av-paper)_88%,transparent)] underline-offset-2 hover:underline"
        >
          Install app
        </button>
      )}
      {push === "off" && (
        <button
          type="button"
          onClick={() => void enablePush()}
          className="cursor-pointer bg-transparent p-0 text-[0.88rem] text-[color-mix(in_srgb,var(--color-av-paper)_88%,transparent)] underline-offset-2 hover:underline"
        >
          Notify me
        </button>
      )}
      {push === "busy" && <span className="text-[0.88rem] opacity-70">One moment…</span>}
      {push === "on" && userId && (
        <button
          type="button"
          onClick={() => void disablePush()}
          className="cursor-pointer bg-transparent p-0 text-[0.88rem] opacity-70 underline-offset-2 hover:underline"
        >
          Mute updates
        </button>
      )}
      {push === "blocked" && <span className="text-[0.88rem] opacity-70">Notifications blocked in browser</span>}
    </span>
  );
}
