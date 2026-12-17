import { NextResponse } from "next/server";
import { sessionProfile } from "@/lib/session";
import { enrolInProgramme, HouseError } from "@/lib/server-mutations";

/** POST /api/enrolments — enrol the signed-in guest in a programme. */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to enrol" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { programme_id?: string };
  const programmeId = body.programme_id ?? "";
  if (!programmeId) return NextResponse.json({ error: "programme is required" }, { status: 400 });
  try {
    const enrolmentId = await enrolInProgramme({ profileId: me.profile.id, programmeId });
    return NextResponse.json({ enrolment_id: enrolmentId });
  } catch (e) {
    if (e instanceof HouseError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
