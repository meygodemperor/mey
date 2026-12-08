import { NextResponse } from "next/server";
import { ownerClient } from "@/lib/owner";

/**
 * Moves, server-side. Single-operator archive: no accounts. A move must
 * belong to a game that exists — that is the whole sanity check.
 */
export async function GET() {
  const { data, error } = await ownerClient()
    .from("meychess_moves")
    .select("*");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ rows: data ?? [] });
}

async function gameExists(gameId: string): Promise<boolean> {
  const { data } = await ownerClient()
    .from("meychess_games")
    .select("id")
    .eq("id", gameId)
    .maybeSingle();
  return data !== null;
}

export async function POST(request: Request) {
  const body = await request.json();
  const rows = Array.isArray(body) ? body : [body];
  for (const row of rows) {
    if (!(await gameExists(row.game_id))) {
      return NextResponse.json({ error: "unknown game" }, { status: 403 });
    }
  }
  const { error } = await ownerClient()
    .from("meychess_moves")
    .upsert(rows, { onConflict: "game_id,ply" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const params = new URL(request.url).searchParams;
  const gameId = params.get("game_id");
  const ply = params.get("ply");
  if (!gameId || !ply)
    return NextResponse.json({ error: "game_id and ply required" }, { status: 400 });
  const { error } = await ownerClient()
    .from("meychess_moves")
    .delete()
    .eq("game_id", gameId)
    .eq("ply", Number(ply));
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
