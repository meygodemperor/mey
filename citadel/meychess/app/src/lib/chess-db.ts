/**
 * The archive data layer — the same `meychess_games` / `meychess_moves`
 * tables the appliance pushes to. IndexedDB is the truth the UI reads;
 * the sync kit converges it with Supabase. The phone writes its own games
 * as the signed-in owner; the appliance writes with the service role.
 *
 * Row ids: games are `gc-<uuid>` (client-owned, appliance convention);
 * moves are `${game_id}#${ply}` — the kit needs a string id, the server
 * key stays (game_id, ply).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { Chess } from "chess.js";
import {
  createMeySyncedStore,
  meyDbGet,
  meyDbPut,
  meyFlushOutbox,
  meyPendingOps,
  type MeyFlushResult,
} from "@meymatrix/pwa/sync";

export type MeyChessColor = "w" | "b";
export type MeyChessStatus = "ongoing" | "finished" | "abandoned";

export interface MeyChessGameRow {
  id: string; // gc-<uuid>, client-owned
  device: string; // chesspi | phone
  level: string; // Beginner … Max
  human_color: MeyChessColor;
  status: MeyChessStatus;
  result: string | null; // 1-0 / 0-1 / 1/2-1/2
  ply_count: number;
  takebacks: number;
  pgn: string | null;
  final_fen: string | null;
  started_at: string;
  ended_at: string | null;
  updated_at: string;
}

export interface MeyChessMoveRow {
  id: `${string}#${number}`; // `${game_id}#${ply}`
  game_id: string;
  ply: number;
  side: MeyChessColor;
  actor: "human" | "engine";
  san: string;
  uci: string;
  fen_after: string;
  moved_at: string;
  updated_at: string;
}

export const gamesStore = createMeySyncedStore<MeyChessGameRow>("games");
export const movesStore = createMeySyncedStore<MeyChessMoveRow>("moves");

export function readAllMeyChessGames(): Promise<MeyChessGameRow[]> {
  return gamesStore.readAll();
}

export function movesForGame(gameId: string): Promise<MeyChessMoveRow[]> {
  return movesStore
    .readAll()
    .then((rows) => rows.filter((r) => r.game_id === gameId).sort((a, b) => a.ply - b.ply));
}

/** The appliance's live game — latest ongoing row for a device. */
export async function currentMeyChessGame(device = "chesspi"): Promise<MeyChessGameRow | null> {
  const rows = await gamesStore.readAll();
  return (
    rows
      .filter((r) => r.device === device && r.status === "ongoing")
      .sort((a, b) => (a.started_at < b.started_at ? 1 : -1))[0] ?? null
  );
}

/** The board after a move, straight from the archive — zero replay cost. */
export function boardAfter(row: MeyChessMoveRow): Chess {
  return new Chess(row.fen_after);
}

export function startMeyChessPhoneGame(opts: { level: string; humanColor: MeyChessColor }): Promise<string> {
  const now = new Date().toISOString();
  const id = `gc-${crypto.randomUUID()}`;
  return gamesStore
    .write({
      id,
      device: "phone",
      level: opts.level,
      human_color: opts.humanColor,
      status: "ongoing",
      result: null,
      ply_count: 0,
      takebacks: 0,
      pgn: null,
      final_fen: null,
      started_at: now,
      ended_at: null,
      updated_at: now,
    })
    .then(() => id);
}

/** PGN — headers + SAN text, built straight from the move rows. */
function buildPgn(sans: string[], humanColor: MeyChessColor, result: string | null): string {
  const headers = [
    '[Event "MeyChess phone"]',
    `[White "${humanColor === "w" ? "Human" : "MeyChess"}"]`,
    `[Black "${humanColor === "w" ? "MeyChess" : "Human"}"]`,
    `[Result "${result ?? "*"}"]`,
  ];
  let body = "";
  sans.forEach((san, i) => {
    if (i % 2 === 0) body += `${i / 2 + 1}. `;
    body += `${san} `;
  });
  return `${headers.join("\n")}\n\n${body}${result ?? "*"}`;
}

/**
 * Record one phone ply, then refresh the game row (ply count, PGN, result).
 * `chess` has ALREADY applied the move; `san`/`uci` come from the chess.js
 * move object. The whole call is local-first: the sync kit pushes later.
 */
export async function recordMeyChessPhonePly(
  gameId: string,
  chess: Chess,
  san: string,
  uci: string,
  actor: "human" | "engine",
): Promise<void> {
  const now = new Date().toISOString();
  const ply = chess.history().length;
  const side: MeyChessColor = chess.turn() === "w" ? "b" : "w"; // just moved
  await movesStore.write({
    id: `${gameId}#${ply}`,
    game_id: gameId,
    ply,
    side,
    actor,
    san,
    uci,
    fen_after: chess.fen(),
    moved_at: now,
    updated_at: now,
  });

  const game = await gamesStore.read(gameId);
  if (!game) return;
  const over = chess.isGameOver();
  const result = over
    ? chess.isCheckmate()
      ? chess.turn() === "w"
        ? "0-1"
        : "1-0"
      : "1/2-1/2"
    : null;
  const sans = (await movesForGame(gameId)).map((m) => m.san);
  await gamesStore.write({
    ...game,
    ply_count: ply,
    status: over ? "finished" : "ongoing",
    result,
    pgn: over ? buildPgn(sans, game.human_color, result) : null,
    final_fen: over ? chess.fen() : null,
    ended_at: over ? now : null,
    updated_at: now,
  });
}

/** Abandon a phone game with moves still on it (New game pressed mid-game). */
export async function abandonMeyChessPhoneGame(gameId: string): Promise<void> {
  const game = await gamesStore.read(gameId);
  if (!game || game.status !== "ongoing") return;
  await gamesStore.write({
    ...game,
    status: "abandoned",
    ended_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
}

// -- flush (push ops, pull mirrors; the seat-state pattern) ------------------

export async function flushMeyChessGames(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox({
    stores: ["games"],
    async pushOp(op) {
      if (op.store !== "games") return;
      if (op.op === "remove") {
        const { error } = await client
          .from("meychess_games")
          .delete()
          .eq("user_id", user.id)
          .eq("id", op.rowId);
        if (error) throw error;
        return;
      }
      const p = (op.payload ?? {}) as Partial<MeyChessGameRow>;
      const { error } = await client
        .from("meychess_games")
        .upsert(
          {
            id: p.id ?? op.rowId,
            user_id: user.id,
            device: p.device ?? "phone",
            level: p.level ?? "Casual",
            human_color: p.human_color ?? "w",
            status: p.status ?? "ongoing",
            result: p.result ?? null,
            ply_count: p.ply_count ?? 0,
            takebacks: p.takebacks ?? 0,
            pgn: p.pgn ?? null,
            final_fen: p.final_fen ?? null,
            started_at: p.started_at ?? new Date().toISOString(),
            ended_at: p.ended_at ?? null,
            updated_at: p.updated_at ?? op.updatedAt,
          },
          { onConflict: "id" },
        );
      if (error) throw error;
    },
  });

  const pending = new Set(
    (await meyPendingOps()).filter((op) => op.store === "games").map((op) => op.rowId),
  );
  const { data: rows, error } = await client.from("meychess_games").select("*");
  if (error) throw error;
  for (const row of (rows ?? []) as Omit<MeyChessGameRow, never>[] as MeyChessGameRow[]) {
    if (pending.has(row.id)) continue;
    const local = await meyDbGet<MeyChessGameRow>("games", row.id);
    if (!local || row.updated_at >= local.updated_at) {
      await meyDbPut("games", { ...row });
    }
  }
  return result;
}

export async function flushMeyChessMoves(client: SupabaseClient): Promise<MeyFlushResult> {
  const { data } = await client.auth.getUser();
  const user = data.user;
  if (!user) return { pushed: 0, failed: 0, errors: [] };

  const result = await meyFlushOutbox({
    stores: ["moves"],
    async pushOp(op) {
      if (op.store !== "moves") return;
      if (op.op === "remove") {
        const [gameId, plyRaw] = op.rowId.split("#");
        const { error } = await client
          .from("meychess_moves")
          .delete()
          .eq("game_id", gameId)
          .eq("ply", Number(plyRaw));
        if (error) throw error;
        return;
      }
      const p = (op.payload ?? {}) as Partial<MeyChessMoveRow>;
      const [gameId, plyRaw] = op.rowId.split("#");
      const { error } = await client
        .from("meychess_moves")
        .upsert(
          {
            game_id: gameId,
            ply: Number(plyRaw),
            side: p.side ?? "w",
            actor: p.actor ?? "human",
            san: p.san ?? "",
            uci: p.uci ?? "",
            fen_after: p.fen_after ?? "",
            moved_at: p.moved_at ?? new Date().toISOString(),
            updated_at: p.updated_at ?? op.updatedAt,
          },
          { onConflict: "game_id,ply" },
        );
      if (error) throw error;
    },
  });

  const pending = new Set(
    (await meyPendingOps()).filter((op) => op.store === "moves").map((op) => op.rowId),
  );
  const { data: rows, error } = await client.from("meychess_moves").select("*");
  if (error) throw error;
  for (const row of (rows ?? []) as {
    game_id: string;
    ply: number;
    side: MeyChessColor;
    actor: "human" | "engine";
    san: string;
    uci: string;
    fen_after: string;
    moved_at: string;
    updated_at: string;
  }[]) {
    const id: MeyChessMoveRow["id"] = `${row.game_id}#${row.ply}`;
    if (pending.has(id)) continue;
    const local = await meyDbGet<MeyChessMoveRow>("moves", id);
    if (!local || row.updated_at >= local.updated_at) {
      await meyDbPut("moves", { ...row, id });
    }
  }
  return result;
}
