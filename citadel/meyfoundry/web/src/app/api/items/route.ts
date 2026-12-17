import { NextResponse } from "next/server";
import { profileDb, sessionProfile } from "@/lib/session";
import type { ItemKind, PhotoSource } from "@/lib/board-types";

/**
 * Catalogue curation. Create stamps created_by from the session
 * profile; set_photo fills the photo slot (builder upload from the
 * meyfoundry-uploads bucket, or a labelled Commons illustration).
 * Writes go through the service client AFTER the session/role checks
 * here — the route handler is the gate, RLS is the second wall.
 */

const KINDS: ItemKind[] = ["suit", "gadget", "armor", "tool", "prop"];
const SOURCES: PhotoSource[] = ["upload", "commons", "none"];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export async function POST(request: Request) {
  const session = await sessionProfile();
  if (!session) {
    return NextResponse.json({ error: "Sign in to curate the catalogue." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Bad request." }, { status: 400 });
  const db = await profileDb();

  if (body.action === "create") {
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const kind = KINDS.includes(body.kind as ItemKind) ? (body.kind as ItemKind) : "gadget";
    const slug = typeof body.slug === "string" && body.slug.trim() ? body.slug.trim() : slugify(name);
    if (!name || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
      return NextResponse.json({ error: "Give the item a name (the slug derives from it)." }, { status: 400 });
    }
    const photoSource = SOURCES.includes(body.photo_source as PhotoSource)
      ? (body.photo_source as PhotoSource)
      : "none";
    const { data, error } = await db
      .from("meyfoundry_items")
      .insert({
        slug,
        name,
        kind,
        description: typeof body.description === "string" ? body.description : "",
        specs: typeof body.specs === "object" && body.specs !== null ? body.specs : {},
        price_cents: Math.max(0, Math.trunc(Number(body.price_cents) || 0)),
        photo_url: typeof body.photo_url === "string" && body.photo_url ? body.photo_url : null,
        photo_source: typeof body.photo_url === "string" && body.photo_url ? photoSource : "none",
        photo_credit: typeof body.photo_credit === "string" ? body.photo_credit : "",
        commons_query: typeof body.commons_query === "string" ? body.commons_query : "",
        created_by: session.profile.id,
      })
      .select("id, slug")
      .maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ id: data?.id, slug: data?.slug });
  }

  if (body.action === "set_photo") {
    const itemId = typeof body.item_id === "string" ? body.item_id : "";
    const photoUrl = typeof body.photo_url === "string" ? body.photo_url.trim() : "";
    if (!itemId || !photoUrl) {
      return NextResponse.json({ error: "Pick an item and a photo." }, { status: 400 });
    }
    const photoSource = SOURCES.includes(body.photo_source as PhotoSource)
      ? (body.photo_source as PhotoSource)
      : "upload";
    const { error } = await db
      .from("meyfoundry_items")
      .update({
        photo_url: photoUrl,
        photo_source: photoSource === "none" ? "upload" : photoSource,
        photo_credit: typeof body.photo_credit === "string" ? body.photo_credit : "",
        commons_query: typeof body.commons_query === "string" ? body.commons_query : "",
      })
      .eq("id", itemId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
