import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

/**
 * POST /api/fleet — bridge from the sky-seat Fleet dashboard to the dev
 * fleet wake daemon. The daemon's /command endpoint is gated by a shared
 * token that nginx injects at the /fleet-command/ location (baked by
 * scripts/fleet.mjs render from ~/.config/meyfleet/fleet-token), so the
 * browser never sees it. Signed-in owners only.
 */
export async function POST(request: NextRequest) {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let slug = "";
  let action = "";
  try {
    const body = (await request.json()) as { slug?: string; action?: string };
    slug = body.slug ?? "";
    action = body.action ?? "";
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  if (!/^[a-z0-9-]+$/.test(slug) || !["start", "stop", "warm"].includes(action)) {
    return NextResponse.json({ error: "bad command" }, { status: 400 });
  }

  try {
    const res = await fetch(`https://dev.meyempire.com/fleet-command/${slug}/${action}`, {
      method: "POST",
      cache: "no-store",
    });
    const text = (await res.text()).trim();
    return NextResponse.json(
      { ok: res.ok, status: res.status, text },
      { status: res.ok ? 200 : 502 },
    );
  } catch (e) {
    return NextResponse.json({ error: `fleet unreachable: ${String(e)}` }, { status: 502 });
  }
}
