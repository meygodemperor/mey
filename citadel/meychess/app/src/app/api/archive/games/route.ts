import { NextResponse } from "next/server";
import { ownerClient } from "@/lib/owner";

/**
 * Games, server-side. Single-operator archive: no accounts, no user ids —
 * the service key lives here and never ships to the client.
 */
export async function GET() {
  const { data, error } = await ownerClient()
    .from("meychess_games")
    .select("*")
    .order("started_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ rows: data ?? [] });
}

export async function POST(request: Request) {
  const body = await request.json();
  const rows = Array.isArray(body) ? body : [body];
  const { error } = await ownerClient()
    .from("meychess_games")
    .upsert(rows, { onConflict: "id" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const { error } = await ownerClient()
    .from("meychess_games")
    .delete()
    .eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
