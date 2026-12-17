import { NextResponse } from "next/server";
import { fail, ok, requireSeatApi, strField } from "@/lib/api";

/** POST adds a hand-written task; PATCH ticks it open/done. */
export async function POST(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const title = strField(body, "title", 300);
  const detail = strField(body, "detail", 500);
  if (title.length < 3) return fail("Write the task.");
  const { data, error } = await svc
    .from("meyparadise_tasks")
    .insert({ home_id: seat.home.id, title, detail })
    .select("id, title")
    .single();
  if (error) return fail(error.message, 500);
  return ok({ task: data }, 201);
}

export async function PATCH(request: Request) {
  const gate = await requireSeatApi();
  if (gate instanceof NextResponse) return gate;
  const { svc, seat } = gate;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const id = strField(body, "id", 80);
  const done = body.done === true;
  if (!id) return fail("A task id is required.");
  const { error } = await svc
    .from("meyparadise_tasks")
    .update({ status: done ? "done" : "open", done_at: done ? new Date().toISOString() : null })
    .eq("id", id)
    .eq("home_id", seat.home.id);
  if (error) return fail(error.message, 500);
  return ok({ id, done });
}
