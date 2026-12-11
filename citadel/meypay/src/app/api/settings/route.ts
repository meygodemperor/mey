import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { serviceClient } from "@/lib/server/db";

/**
 * POST /api/settings — simulator behaviour switches only.
 * GET returns the masked secret status: presence + a sha256 fingerprint
 * prefix. The secret itself never leaves the server.
 */
export async function GET() {
  const secret = process.env.MEYPAY_WEBHOOK_SECRET ?? "";
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const fingerprint = secret ? createHash("sha256").update(secret).digest("hex").slice(0, 8) : null;
  return NextResponse.json({
    webhook_secret_configured: secret.length > 0,
    webhook_secret_fingerprint: fingerprint,
    webhook_secret_length: secret.length,
    service_role_configured: serviceRole.length > 0,
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.duplicate_webhooks === "boolean") patch.duplicate_webhooks = body.duplicate_webhooks;
  if (typeof body.out_of_order === "boolean") patch.out_of_order = body.out_of_order;
  if (Object.keys(patch).length === 1) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }
  const db = serviceClient();
  const { data, error } = await db
    .from("meypay_sim_config")
    .update(patch)
    .eq("id", 1)
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ config: data });
}
