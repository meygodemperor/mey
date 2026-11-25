import { NextResponse } from "next/server";
import { pushSetpoint } from "@/lib/drone-link";
import { sanitiseSetpoint } from "@/lib/protocol";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const status = pushSetpoint(sanitiseSetpoint(body));
  return NextResponse.json(status, {
    headers: { "cache-control": "no-store" },
  });
}
