import { NextResponse } from "next/server";
import { sessionProfile } from "@/lib/session";
import { upsertJournalEntry, HouseError } from "@/lib/server-mutations";

/**
 * POST /api/journal — one journal upsert (offline flush target),
 * deduped server-side on (profile, client_id).
 */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    client_id?: string;
    title?: string;
    body?: string;
    mood?: string;
    entry_on?: string;
  };
  const clientId = body.client_id ?? "";
  if (!clientId) return NextResponse.json({ error: "client_id is required" }, { status: 400 });
  try {
    await upsertJournalEntry({
      profileId: me.profile.id,
      clientId,
      title: body.title ?? "",
      body: body.body ?? "",
      mood: body.mood ?? "",
      entryOn: body.entry_on ?? new Date().toISOString().slice(0, 10),
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof HouseError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
