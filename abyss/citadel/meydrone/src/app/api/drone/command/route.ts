import { NextResponse } from "next/server";
import { isAction, queueAction, setHeadless } from "@/lib/drone-link";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const payload = (body ?? {}) as { action?: unknown; headless?: unknown };

  if (typeof payload.headless === "boolean") {
    return NextResponse.json(setHeadless(payload.headless), {
      headers: { "cache-control": "no-store" },
    });
  }

  if (!isAction(payload.action)) {
    return NextResponse.json(
      { error: "action must be onekey | stop | calibrate | flip" },
      { status: 400 },
    );
  }

  return NextResponse.json(queueAction(payload.action), {
    headers: { "cache-control": "no-store" },
  });
}
