import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { sessionHero } from "@/lib/session";
import { notify } from "@/lib/notify";

/**
 * Agency events:
 *  { action: "create-event", title, place?, startsAt, wardId? }
 *  { action: "rsvp", eventId }   — toggle attendance
 */
export async function POST(request: NextRequest) {
  const hero = await sessionHero();
  if (!hero) return NextResponse.json({ error: "Sign in to act." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.action !== "string") {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }
  const sb = await createServerSupabaseClient();

  if (body.action === "create-event") {
    const title = String(body.title ?? "").trim();
    const startsAt = String(body.startsAt ?? "");
    if (title.length < 3) return NextResponse.json({ error: "Name the event." }, { status: 400 });
    const when = new Date(startsAt);
    if (Number.isNaN(when.getTime())) return NextResponse.json({ error: "Pick a real date and time." }, { status: 400 });
    const wardId = typeof body.wardId === "string" && body.wardId ? body.wardId : hero.wardId;
    if (!wardId) return NextResponse.json({ error: "Set your ward on your Hero card first." }, { status: 400 });
    const { data: created, error } = await sb.from("meyvanguard_events").insert({
      ward_id: wardId,
      host_hero_id: hero.heroId,
      title: title.slice(0, 200),
      place: String(body.place ?? "").trim().slice(0, 200),
      starts_at: when.toISOString(),
    }).select("id").maybeSingle();
    if (error || !created) return NextResponse.json({ error: error?.message ?? "The event didn't post." }, { status: 400 });
    return NextResponse.json({ ok: true, id: created.id });
  }

  if (body.action === "rsvp") {
    const eventId = String(body.eventId ?? "");
    if (!eventId) return NextResponse.json({ error: "Missing event." }, { status: 400 });
    const { data: event } = await sb
      .from("meyvanguard_events")
      .select("id, title, host_hero_id")
      .eq("id", eventId)
      .maybeSingle();
    if (!event) return NextResponse.json({ error: "Unknown event." }, { status: 404 });
    const { data: existing } = await sb
      .from("meyvanguard_event_rsvps")
      .select("id")
      .eq("event_id", event.id)
      .eq("hero_id", hero.heroId)
      .maybeSingle();
    if (existing) {
      const { error } = await sb.from("meyvanguard_event_rsvps").delete().eq("id", existing.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ ok: true, mine: false });
    }
    const { error } = await sb.from("meyvanguard_event_rsvps").insert({ event_id: event.id, hero_id: hero.heroId });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    await notify(event.host_hero_id, "event-rsvp", `${hero.displayName} is coming to “${event.title}”.`, "/agency", hero.heroId);
    return NextResponse.json({ ok: true, mine: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
