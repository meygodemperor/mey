import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { RESEARCH_TAGS, type ResearchTag } from "@/lib/board-types";

/** POST /api/research — append a research-log entry (author = session). */
export async function POST(request: NextRequest) {
  const session = await createServerSupabaseClient();
  const { data: auth } = await session.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const title = String(body.title ?? "").trim();
  const text = String(body.body ?? "").trim();
  const tag = String(body.tag ?? "note") as ResearchTag;
  if (!title || title.length > 200) return NextResponse.json({ error: "title required" }, { status: 400 });
  if (!RESEARCH_TAGS.includes(tag)) return NextResponse.json({ error: "bad tag" }, { status: 400 });

  const { data, error } = await session
    .from("meygalaxy_research")
    .insert({ author_id: auth.user.id, title, body: text.slice(0, 8000), tag })
    .select("*")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ entry: data });
}
