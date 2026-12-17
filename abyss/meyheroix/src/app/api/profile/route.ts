import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { notify, svc } from "@/lib/server-mutations";

/**
 * POST /api/profile — create (or update) the signed-in hero's Hero Card.
 * Slug derives from the display name; collisions get a numeric suffix.
 */
function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "hero";
}

export async function POST(request: NextRequest) {
  const session = await createServerSupabaseClient();
  const { data } = await session.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "bad json" }, { status: 400 });
  }
  const displayName = String(body.display_name ?? "").trim().slice(0, 80);
  const titleLine = String(body.title_line ?? "").trim().slice(0, 160);
  const persona = String(body.persona ?? "").trim().slice(0, 2000);
  const location = String(body.location ?? "").trim().slice(0, 120);
  const avatarUrl = String(body.avatar_url ?? "").trim().slice(0, 1000);
  if (!displayName) return NextResponse.json({ error: "display name required" }, { status: 400 });

  const sb = svc();
  const { data: existing } = await sb
    .from("meyheroix_profiles")
    .select("id,slug")
    .eq("user_id", data.user.id)
    .maybeSingle();
  if (existing) {
    const { error } = await sb
      .from("meyheroix_profiles")
      .update({
        display_name: displayName,
        title_line: titleLine,
        persona,
        location,
        ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
      })
      .eq("id", (existing as { id: string }).id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, slug: (existing as { slug: string }).slug, created: false });
  }

  let slug = slugify(displayName);
  for (let i = 2; i < 50; i++) {
    const { data: clash } = await sb
      .from("meyheroix_profiles")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!clash) break;
    slug = `${slugify(displayName)}-${i}`;
  }
  const { data: created, error } = await sb
    .from("meyheroix_profiles")
    .insert({
      user_id: data.user.id,
      slug,
      display_name: displayName,
      title_line: titleLine,
      persona,
      location,
      avatar_url: avatarUrl || null,
    })
    .select("id,slug")
    .single();
  if (error || !created) {
    return NextResponse.json({ error: error?.message ?? "insert failed" }, { status: 500 });
  }
  // First Deed badge is earned on the first deed; welcome notification now.
  await notify(
    (created as { id: string }).id,
    "system",
    `Welcome to MeyHeroix, ${displayName.split(" ")[0]}`,
    "Your Hero Card is live. Log a deed with a photo to mint your first impact.",
    "system",
  );
  return NextResponse.json({ ok: true, slug: (created as { slug: string }).slug, created: true });
}
