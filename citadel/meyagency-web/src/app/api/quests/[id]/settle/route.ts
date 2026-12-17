import { NextResponse } from "next/server";
import { sessionProfile } from "@/lib/session";
import { settleQuest } from "@/lib/server-mutations";

/**
 * POST /api/quests/:id/settle { outcome } — settle the market once.
 * completed: requires a quorum-completed acceptance (RPC re-checks).
 * failed: quest owner only (RPC re-checks). A replay returns
 * { already: true } and pays nothing — double-settle is impossible.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to settle" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { outcome?: string };
  const outcome = body.outcome === "completed" || body.outcome === "failed" ? body.outcome : null;
  if (!outcome) return NextResponse.json({ error: "outcome must be completed or failed" }, { status: 400 });
  try {
    const result = await settleQuest({ questId: id, outcome, byProfileId: me.profile.id });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "settle failed";
    const status = /only the quest owner/i.test(msg) ? 403 : /already settled/i.test(msg) ? 409 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
