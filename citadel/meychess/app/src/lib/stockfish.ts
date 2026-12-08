/**
 * The analysis engine — the OFFICIAL stockfish npm package (WASM build,
 * vendored into /engine), driven over plain UCI. The wrapper is the only
 * glue: start one worker, ask for a depth-limited evaluation of a FEN,
 * get the score from White's perspective.
 *
 * The chess rules / PGN stay with chess.js; the engine stays Stockfish —
 * no chess logic lives here.
 */
import { Chess } from "chess.js";

export type StockfishScore = { cp: number | null; mate: number | null };

let worker: Worker | null = null;
let ready: Promise<Worker> | null = null;
let seq = 0;

type Job = {
  resolve: (score: StockfishScore) => void;
  reject: (err: Error) => void;
};

const jobs = new Map<number, Job>();

function ensureWorker(): Promise<Worker> {
  if (ready) return ready;
  ready = new Promise((resolve, reject) => {
    const w = new Worker("/engine/stockfish-19-lite-single.js");
    w.onmessage = (event: MessageEvent<string>) => {
      const line = typeof event.data === "string" ? event.data : "";
      // "info depth 12 ... score cp 34 ..." | "info ... score mate 3" | "bestmove e2e4"
      if (line.startsWith("info") && line.includes("score")) {
        const m = /score (cp|mate) (-?\d+)/.exec(line);
        const d = /depth (\d+)/.exec(line);
        if (m) {
          const job = jobs.get(seq); // the in-flight job (single-flight queue)
          if (job && d && Number(d[1]) >= 1) lastScore.set(seq, m[1] === "cp"
            ? { cp: Number(m[2]), mate: null }
            : { cp: null, mate: Number(m[2]) });
        }
      } else if (line.startsWith("bestmove")) {
        const job = jobs.get(seq);
        if (job) {
          jobs.delete(seq);
          const score = lastScore.get(seq) ?? { cp: 0, mate: null };
          lastScore.delete(seq);
          job.resolve(score);
        }
      } else if (line.startsWith("uciok")) {
        resolve(w);
      }
    };
    w.onerror = (event) => {
      reject(new Error(`stockfish worker: ${event.message ?? "error"}`));
    };
    w.postMessage("uci");
  });
  return ready;
}

/** The latest score seen for the in-flight search, from the mover's side. */
const lastScore = new Map<number, StockfishScore>();

/**
 * Evaluate a position: the score in centipawns from WHITE's perspective
 * (mate scores come through as very large cp values). UCI reports scores
 * relative to the side to move — the sign flip here is the whole trick.
 */
export async function evaluateFen(fen: string, depth = 12): Promise<number> {
  const chess = new Chess(fen);
  // Terminal positions: the engine can't search them — the result is known.
  if (chess.isGameOver()) {
    if (chess.isCheckmate()) return chess.turn() === "w" ? -100000 : 100000;
    return 0; // stalemate / draw
  }
  const w = await ensureWorker();
  const id = ++seq;
  const score = await new Promise<StockfishScore>((resolve, reject) => {
    jobs.set(id, { resolve, reject });
    w.postMessage(`position fen ${fen}`);
    w.postMessage(`go depth ${depth}`);
  });
  const sideToMove = chess.turn() === "w" ? 1 : -1;
  if (score.mate !== null) return (score.mate > 0 ? 100000 - score.mate : -100000 - score.mate) * sideToMove;
  return (score.cp ?? 0) * sideToMove;
}

/** Quality of a move: the centipawn swing from the MOVER's perspective. */
export async function analyzePlies(
  fensBefore: string[],
  depth = 12,
  onProgress?: (done: number, total: number) => void,
): Promise<number[]> {
  const evals: number[] = [];
  for (let i = 0; i < fensBefore.length; i += 1) {
    const cp = await evaluateFen(fensBefore[i], depth);
    evals.push(cp);
    onProgress?.(i + 1, fensBefore.length);
  }
  return evals;
}

/** Lichess-style centipawn-loss bands — the community-standard cut-offs. */
export function classifyMove(cpl: number): { label: string; className: string } {
  if (cpl <= 25) return { label: "best", className: "text-ch-good" };
  if (cpl <= 100) return { label: "good", className: "text-ch-ink" };
  if (cpl <= 250) return { label: "inaccuracy", className: "text-ch-warn" };
  if (cpl <= 500) return { label: "mistake", className: "text-ch-accent" };
  return { label: "blunder", className: "text-ch-bad" };
}
