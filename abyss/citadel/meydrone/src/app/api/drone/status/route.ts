import { NextResponse } from "next/server";
import { getStatus } from "@/lib/drone-link";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getStatus(), {
    headers: { "cache-control": "no-store" },
  });
}
