import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";

/** POST /api/worlds — build a quest world owned by the caller. */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in to build a world" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    tagline?: string;
    description?: string;
    commons_query?: string;
  };
  const name = (body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "world name is required" }, { status: 400 });
  const { data, error } = await svc()
    .from("meyagency_worlds")
    .insert({
      owner_id: me.profile.id,
      name: name.slice(0, 120),
      tagline: (body.tagline ?? "").trim().slice(0, 200),
      description: (body.description ?? "").trim().slice(0, 2000),
      commons_query: (body.commons_query ?? "").trim().slice(0, 120),
      status: "live",
    })
    .select("*")
    .single();
  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? "world was not created" }, { status: 500 });
  }
  return NextResponse.json({ world: data });
}
