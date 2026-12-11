import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient, createServiceSupabaseClient } from "@meymatrix/supabase/server";

/**
 * POST /api/discussions — post to a lesson thread. Author is stamped
 * from the session server-side; the row then streams to the thread via
 * Supabase Realtime.
 */
export async function POST(request: NextRequest) {
  const session = await createServerSupabaseClient();
  const { data } = await session.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { lesson_id?: string; body?: string } | null;
  const lessonId = String(body?.lesson_id ?? "");
  const text = String(body?.body ?? "").trim();
  if (!lessonId || text.length === 0 || text.length > 2000) {
    return NextResponse.json({ error: "lesson_id and a 1–2000 char body are required" }, { status: 400 });
  }

  const svc = createServiceSupabaseClient();
  const { data: row, error } = await svc
    .from("meylearn_discussions")
    .insert({ lesson_id: lessonId, author_id: data.user.id, body: text })
    .select("id,lesson_id,author_id,body,created_at")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ post: row });
}
