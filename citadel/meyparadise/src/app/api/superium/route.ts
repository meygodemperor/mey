import { NextResponse } from "next/server";
import { fail, ok, requireSeatApi, strField } from "@/lib/api";

/**
 * Superium mutations: POST action=link requests a link from my home
 * to a directory citadel; POST action=announce publishes an
 * announcement from my home to the shared board.
 */
export async function POST(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const action = strField(body, "action", 20);

  if (action === "link") {
    const citadelId = strField(body, "citadelId", 80);
    const message = strField(body, "message", 500);
    if (!citadelId) return fail("Pick a citadel to link to.");
    const { data, error } = await svc
      .from("meyparadise_link_requests")
      .upsert(
        { from_home_id: seat.home.id, to_citadel_id: citadelId, message, status: "pending" },
        { onConflict: "from_home_id,to_citadel_id" },
      )
      .select("id, status")
      .single();
    if (error) return fail(error.message, 500);
    return ok({ link: data }, 201);
  }

  if (action === "announce") {
    const title = strField(body, "title", 200);
    const text = strField(body, "body", 1000);
    if (title.length < 3) return fail("Give the announcement a title.");
    const { data, error } = await svc
      .from("meyparadise_announcements")
      .insert({ home_id: seat.home.id, title, body: text })
      .select("id, title")
      .single();
    if (error) return fail(error.message, 500);
    return ok({ announcement: data }, 201);
  }

  return fail("Unknown Superium action.");
}
