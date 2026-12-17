import { NextResponse } from "next/server";
import { sessionProfile } from "@/lib/session";
import { createAnnouncement, HouseError } from "@/lib/server-mutations";

/** POST /api/announcements — keeper posts to the Call board. */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  if (me.profile.kind !== "keeper") {
    return NextResponse.json({ error: "only the keeper posts announcements" }, { status: 403 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    sanctuary_id?: string;
    title?: string;
    body?: string;
    pinned?: boolean;
  };
  const title = (body.title ?? "").trim();
  if (!body.sanctuary_id || !title) {
    return NextResponse.json({ error: "sanctuary and title are required" }, { status: 400 });
  }
  try {
    const id = await createAnnouncement({
      sanctuaryId: body.sanctuary_id,
      authorId: me.profile.id,
      title,
      body: body.body ?? "",
      pinned: body.pinned === true,
    });
    return NextResponse.json({ id });
  } catch (e) {
    if (e instanceof HouseError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
