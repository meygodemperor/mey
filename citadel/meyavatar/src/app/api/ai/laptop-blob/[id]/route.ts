import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";
import { meyAiLaptop } from "@/lib/ai/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Serve a laptop OpenCode blob (e.g. a subagent screenshot) to the signed-in
 * browser. The laptop credentials stay server-side; the browser only ever
 * sees this same-origin route, so production can display dev screenshots
 * without exposing the laptop directly.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const laptop = meyAiLaptop();
  if (!laptop) {
    return NextResponse.json({ error: "Laptop subagent is not configured.", code: "laptop_unconfigured" }, { status: 503 });
  }
  const { id } = await params;
  if (!/^[A-Za-z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: "Invalid blob id." }, { status: 400 });
  }
  try {
    const upstream = await fetch(`${laptop.url}/api/experimental/blob/${encodeURIComponent(id)}/content`, {
      headers: {
        ...(laptop.password
          ? { authorization: `Basic ${Buffer.from(`opencode:${laptop.password}`).toString("base64")}` }
          : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
    if (!upstream.ok) {
      return NextResponse.json({ error: `Laptop blob answered ${upstream.status}.` }, { status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502 });
    }
    const bytes = await upstream.arrayBuffer();
    return new Response(bytes, {
      headers: {
        "content-type": upstream.headers.get("content-type") ?? "application/octet-stream",
        "cache-control": "private, max-age=300",
      },
    });
  } catch {
    return NextResponse.json({ error: "The laptop subagent could not be reached." }, { status: 502 });
  }
}
