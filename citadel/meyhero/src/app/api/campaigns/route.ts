import { NextResponse, type NextRequest } from "next/server";
import { HERO_PATHS } from "@/lib/rank";
import { sessionHero, svc } from "@/lib/session";
import type { HeroPath } from "@/lib/types";

/**
 * Campaign funnel mutations:
 *  { action: "apply", campaign_id?, kind, email, name, handle?, city?,
 *    path?, message? }
 *      → public (the funnel's front door): a pending application row.
 *        The waitlist is kind='waitlist' with no campaign.
 *  { action: "accept", application_id }
 *      → signed-in hero only: creates the applicant's hero profile and
 *        stamps hero_id + status='accepted' on the application.
 *  { action: "decline", application_id }
 *      → signed-in hero only: status='declined'.
 */

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }

  if (body.action === "apply") {
    const email = String(body.email ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return NextResponse.json({ error: "A valid email starts the application." }, { status: 400 });
    }
    const kind = body.kind === "campaign" ? "campaign" : "waitlist";
    const path = (HERO_PATHS as string[]).includes(String(body.path))
      ? (String(body.path) as HeroPath)
      : "Guardian";
    const campaignId =
      kind === "campaign" && typeof body.campaign_id === "string" && body.campaign_id
        ? body.campaign_id
        : null;
    if (kind === "campaign") {
      if (!campaignId) return NextResponse.json({ error: "Pick a campaign to apply to." }, { status: 400 });
      const { data: campaign } = await svc()
        .from("meyhero_campaigns")
        .select("id")
        .eq("id", campaignId)
        .maybeSingle();
      if (!campaign) return NextResponse.json({ error: "Unknown campaign." }, { status: 404 });
    }
    const { data: created, error } = await svc()
      .from("meyhero_applications")
      .insert({
        campaign_id: campaignId,
        kind,
        email,
        name: String(body.name ?? "").trim().slice(0, 80),
        handle: String(body.handle ?? "").trim().slice(0, 40),
        city: String(body.city ?? "").trim().slice(0, 60),
        path,
        message: String(body.message ?? "").trim().slice(0, 600),
        status: "pending",
      })
      .select("id")
      .maybeSingle();
    if (error || !created) {
      return NextResponse.json({ error: error?.message ?? "The application didn't land." }, { status: 400 });
    }
    return NextResponse.json({ ok: true, id: created.id });
  }

  if (body.action === "accept" || body.action === "decline") {
    const session = await sessionHero();
    if (!session) return NextResponse.json({ error: "Sign in to run acceptances." }, { status: 401 });
    const applicationId = String(body.application_id ?? "");
    if (!applicationId) return NextResponse.json({ error: "Missing application." }, { status: 400 });
    const { data: app } = await svc()
      .from("meyhero_applications")
      .select("*")
      .eq("id", applicationId)
      .maybeSingle();
    if (!app) return NextResponse.json({ error: "Unknown application." }, { status: 404 });

    if (body.action === "decline") {
      if (app.status === "accepted") {
        return NextResponse.json({ error: "Already accepted — their profile exists." }, { status: 409 });
      }
      const { error } = await svc()
        .from("meyhero_applications")
        .update({ status: "declined" })
        .eq("id", app.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, status: "declined" });
    }

    // accept → create the hero profile (idempotent: already-accepted rows
    // return their stamped hero).
    if (app.status === "accepted" && app.hero_id) {
      return NextResponse.json({ ok: true, status: "accepted", hero_id: app.hero_id, replayed: true });
    }
    const displayName = (app.name || app.email.split("@")[0]).trim().slice(0, 80);
    const handleBase =
      app.handle.replace(/^@/, "").toLowerCase().replace(/[^a-z0-9_.-]/g, "") ||
      slugify(displayName) ||
      "hero";
    const handle = `@${handleBase}`.slice(0, 40);
    const baseSlug = slugify(handleBase) || "hero";
    // Unique slug/handle: probe suffixes until free (campaign heroes are
    // public figures; a collision must never block acceptance).
    let slug = baseSlug;
    let finalHandle = handle;
    for (let n = 2; n <= 9; n++) {
      const [{ data: s }, { data: h }] = await Promise.all([
        svc().from("meyhero_profiles").select("id").eq("slug", slug).maybeSingle(),
        svc().from("meyhero_profiles").select("id").eq("handle", finalHandle).maybeSingle(),
      ]);
      if (!s && !h) break;
      slug = `${baseSlug}-${n}`;
      finalHandle = `@${handleBase}-${n}`.slice(0, 40);
    }
    const { data: profile, error } = await svc()
      .from("meyhero_profiles")
      .insert({
        slug,
        handle: finalHandle,
        display_name: displayName,
        city: app.city,
        path: app.path,
        bio: app.message ? app.message.slice(0, 280) : "",
      })
      .select("id")
      .maybeSingle();
    if (error || !profile) {
      return NextResponse.json({ error: error?.message ?? "Profile creation failed." }, { status: 400 });
    }
    const { error: stampError } = await svc()
      .from("meyhero_applications")
      .update({ status: "accepted", hero_id: profile.id })
      .eq("id", app.id);
    if (stampError) return NextResponse.json({ error: stampError.message }, { status: 400 });
    return NextResponse.json({ ok: true, status: "accepted", hero_id: profile.id, slug });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
