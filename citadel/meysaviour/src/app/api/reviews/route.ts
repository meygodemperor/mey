import { NextResponse, type NextRequest } from "next/server";
import { requireSeat, seatError, asInt, asString, isUuid } from "@/lib/seat";

/**
 * POST /api/reviews — a seat files an after-action review per incident.
 * Effectiveness 1-5 plus what worked and what to change next time.
 */
export async function POST(request: NextRequest) {
  const gate = await requireSeat();
  if ("error" in gate) return gate.error;
  const { client, user, profile } = gate.ctx;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return seatError("bad json", 400);
  }
  if (!isUuid(body.incident_id)) return seatError("an incident is required", 400);
  const effectiveness = asInt(body.effectiveness, 0);
  if (effectiveness < 1 || effectiveness > 5) return seatError("effectiveness must be 1-5", 400);
  const summary = asString(body.summary, 3000).trim();
  if (summary.length < 10) return seatError("the review summary needs a few sentences", 400);

  const { data, error } = await client
    .from("meysaviour_reviews")
    .insert({
      incident_id: body.incident_id,
      author_user_id: user.id,
      author_label: `${profile.display_name || "Seat"} (${profile.role})`,
      effectiveness,
      summary,
      lessons: asString(body.lessons, 3000),
    })
    .select("id,incident_id")
    .maybeSingle();
  if (error) return seatError(error.message, 400);
  return NextResponse.json({ ...data, created: true }, { status: 201 });
}
