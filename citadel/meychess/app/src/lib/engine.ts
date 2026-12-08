/**
 * The engine seat — js-chess-engine (pure JS, no WASM, ships its own
 * types), so play works offline and in node. The five-level ladder maps
 * onto the appliance's Beginner→Max names.
 *
 * The "libraries everywhere, no hand-written chess logic" law holds:
 * chess.js owns rules/SAN, js-chess-engine owns play.
 */
import { aiMove, status } from "js-chess-engine";

export const LEVELS = ["Beginner", "Casual", "Club", "Strong", "Max"] as const;

const ENGINE_LEVEL: Record<string, number> = {
  Beginner: 1,
  Casual: 2,
  Club: 3,
  Strong: 4,
  Max: 5,
};

/** The engine's reply for a position, as lowercase algebraic squares. */
export async function engineReply(fen: string, level: string): Promise<{ from: string; to: string }> {
  const engineLevel = ENGINE_LEVEL[level] ?? 2;
  // Yield a frame first so "MeyChess is thinking…" paints before the sync
  // engine search blocks the thread.
  await new Promise((resolve) => setTimeout(resolve, 30));
  // js-chess-engine's aiMove returns a one-key map { FROM: TO }.
  const reply = aiMove(status(fen), engineLevel) as Record<string, string>;
  const from = Object.keys(reply)[0];
  return { from: from.toLowerCase(), to: reply[from].toLowerCase() };
}
