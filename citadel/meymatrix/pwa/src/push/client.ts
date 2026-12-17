/**
 * Push opt-in — browser side. The subscription is stored in the shared
 * `mey_push_subscriptions` table so any Mey app server can notify the user.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { meyIsDevTier } from "../config";

export function meyUrlBase64ToUint8Array(base64: string): Uint8Array {
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = window.atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export async function getMeyPushSubscription(): Promise<PushSubscription | null> {
  // Dev tier holds no worker — `serviceWorker.ready` would pend forever.
  if (meyIsDevTier()) return null;
  const reg = await navigator.serviceWorker?.ready;
  return (await reg?.pushManager.getSubscription()) ?? null;
}

export async function subscribeMeyPush(vapidPublicKey: string): Promise<PushSubscription> {
  if (meyIsDevTier()) throw new Error("Push is not available on the dev tier.");
  const reg = await navigator.serviceWorker?.ready;
  if (!reg) throw new Error("The offline worker is not ready yet.");
  const existing = await reg.pushManager.getSubscription();
  if (existing) return existing;
  return reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: meyUrlBase64ToUint8Array(vapidPublicKey).buffer as ArrayBuffer,
  });
}

export async function unsubscribeMeyPush(client: SupabaseClient, userId: string): Promise<void> {
  if (meyIsDevTier()) return;
  const sub = await getMeyPushSubscription();
  if (sub) await sub.unsubscribe();
  if (sub) {
    await client.from("mey_push_subscriptions").delete().eq("user_id", userId).eq("endpoint", sub.endpoint);
  }
}

export async function saveMeyPushSubscription(
  client: SupabaseClient,
  userId: string,
  subscription: PushSubscription,
): Promise<void> {
  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
    throw new Error("That push subscription is missing its keys.");
  }
  const { error } = await client.from("mey_push_subscriptions").upsert(
    { user_id: userId, endpoint: json.endpoint, p256dh: json.keys.p256dh, auth: json.keys.auth },
    { onConflict: "user_id,endpoint" },
  );
  if (error) throw error;
}
