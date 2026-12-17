import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";
import { setPracticeCompletion, HouseError } from "@/lib/server-mutations";

/**
 * POST /api/practice — one practice check-in (offline flush target).
 * Verifies the enrolment belongs to the caller, then applies the
 * check idempotently (insert-or-ignore / delete).
 */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    enrolment_id?: string;
    item_id?: string;
    done_on?: string;
    checked?: boolean;
  };
  const enrolmentId = body.enrolment_id ?? "";
  const itemId = body.item_id ?? "";
  const doneOn = body.done_on ?? new Date().toISOString().slice(0, 10);
  if (!enrolmentId || !itemId) {
    return NextResponse.json({ error: "enrolment and item are required" }, { status: 400 });
  }
  const { data: enrolment } = await svc()
    .from("meycitadel_enrolments")
    .select("profile_id")
    .eq("id", enrolmentId)
    .maybeSingle();
  if (!enrolment) return NextResponse.json({ error: "enrolment not found" }, { status: 404 });
  if ((enrolment as { profile_id: string }).profile_id !== me.profile.id && me.profile.kind !== "keeper") {
    return NextResponse.json({ error: "that enrolment is not yours" }, { status: 403 });
  }
  try {
    await setPracticeCompletion({ enrolmentId, itemId, doneOn, checked: body.checked === true });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof HouseError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
