import { NextResponse, type NextRequest } from "next/server";
import { HERO_PATHS } from "@/lib/rank";
import { sessionHero, svc } from "@/lib/session";

/**
 * Profile edit: { displayName?, handle?, city?, path?, bio?, avatarPath? }
 * — the signed-in hero's own row only (service client scoped to their id).
 */
export async function POST(request: NextRequest) {
  const session = await sessionHero();
  if (!session) return NextResponse.json({ error: "Sign in to edit your profile." }, { status: 401 });
  const hero = session.hero;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Missing profile." }, { status: 400 });
  }
  const patch: Record<string, unknown> = {};
  if (typeof body.displayName === "string" && body.displayName.trim()) {
    patch.display_name = body.displayName.trim().slice(0, 80);
  }
  if (typeof body.handle === "string" && body.handle.trim()) {
    const handle = body.handle.trim().startsWith("@") ? body.handle.trim() : `@${body.handle.trim()}`;
    if (!/^@[a-zA-Z0-9_.-]+$/.test(handle)) {
      return NextResponse.json({ error: "Handle: letters, numbers, _ . - only." }, { status: 400 });
    }
    patch.handle = handle.slice(0, 40);
  }
  if (typeof body.city === "string") patch.city = body.city.trim().slice(0, 60);
  if (typeof body.bio === "string") patch.bio = body.bio.trim().slice(0, 280);
  if (typeof body.path === "string" && (HERO_PATHS as string[]).includes(body.path)) {
    patch.path = body.path;
  }
  if (typeof body.avatarPath === "string" && body.avatarPath) {
    patch.avatar_path = body.avatarPath.slice(0, 600);
  }
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "Nothing to save." }, { status: 400 });
  }
  if (patch.handle) {
    const { data: clash } = await svc()
      .from("meyhero_profiles")
      .select("id")
      .eq("handle", patch.handle)
      .neq("id", hero.id)
      .maybeSingle();
    if (clash) return NextResponse.json({ error: "That handle is taken." }, { status: 409 });
  }
  const { error } = await svc().from("meyhero_profiles").update(patch).eq("id", hero.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
