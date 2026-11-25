import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { configureMeyPush, sendMeyPush } from "@meymatrix/pwa/push/server";

/**
 * Test/self send — delivers a push to the caller's own devices. The client
 * toggle calls this after subscribing so the user sees proof it works.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });

  const { title, body, url } = (await request.json().catch(() => ({}))) as {
    title?: string;
    body?: string;
    url?: string;
  };
  const vapidPublic = process.env.NEXT_PUBLIC_MEY_PUSH_VAPID_PUBLIC;
  const vapidPrivate = process.env.MEY_PUSH_VAPID_PRIVATE;
  if (!vapidPublic || !vapidPrivate) {
    return NextResponse.json({ error: "Push is not configured on the server." }, { status: 503 });
  }
  configureMeyPush({
    contact: "mailto:avatar@meyempire.com",
    publicKey: vapidPublic,
    privateKey: vapidPrivate,
  });
  const client = await createServerSupabaseClient();
  const result = await sendMeyPush(client, user.id, {
    title: title ?? "MeyAvatar",
    body: body ?? "The seats remember you.",
    url: url ?? "/transcend",
  });
  return NextResponse.json(result);
}
