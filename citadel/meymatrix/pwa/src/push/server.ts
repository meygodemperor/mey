/**
 * Push fan-out — server side only (Route Handlers, Server Actions). Reads the
 * user's subscriptions from `mey_push_subscriptions` and delivers via web-push.
 * Never import from client code — `web-push` is Node-only.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";

export interface MeyPushKeys {
  contact: string;
  publicKey: string;
  privateKey: string;
}

let configured = false;

export function configureMeyPush(keys: MeyPushKeys): void {
  if (configured) return;
  webpush.setVapidDetails(keys.contact, keys.publicKey, keys.privateKey);
  configured = true;
}

export interface MeyPushSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export async function loadMeyPushSubscriptions(
  client: SupabaseClient,
  userId: string,
): Promise<MeyPushSubscription[]> {
  const { data, error } = await client
    .from("mey_push_subscriptions")
    .select("endpoint,p256dh,auth")
    .eq("user_id", userId);
  if (error) throw error;
  return (data ?? []) as MeyPushSubscription[];
}

export interface MeyPushPayload {
  title: string;
  body: string;
  url?: string;
}

/** Sends to every subscription; prunes endpoints the push service rejects. */
export async function sendMeyPush(
  client: SupabaseClient,
  userId: string,
  payload: MeyPushPayload,
): Promise<{ sent: number; pruned: number }> {
  const subs = await loadMeyPushSubscriptions(client, userId);
  let sent = 0;
  let pruned = 0;
  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload),
      );
      sent += 1;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await client.from("mey_push_subscriptions").delete().eq("user_id", userId).eq("endpoint", sub.endpoint);
        pruned += 1;
      } else {
        throw err;
      }
    }
  }
  return { sent, pruned };
}
