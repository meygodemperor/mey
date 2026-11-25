"use client";

/**
 * game-bridge — the typed contract between the page and Ember Forge.
 *
 * MIRROR: game/src/bridge.gd + game/src/main.gd (`_on_js_command`).
 * Keep kinds and payload shapes in sync on both sides.
 *
 * Transport: same JS context, JSON strings both ways.
 * - Game -> app: the game calls `window.__meyGame.emit(kind, payloadJson)`.
 *   Registered here BEFORE the engine boots.
 * - App -> game: we call `window.__meyGameReceive(kind, payloadJson)`.
 *   Registered by the game at boot via JavaScriptBridge.
 */

// --- game -> app events -------------------------------------------------------
export interface GameReadyEvent {
  kind: "ready";
  payload: Record<string, never>;
}
export interface GameScoreEvent {
  kind: "score";
  payload: { score: number; combo: number; total: number };
}
export interface GameWaveClearedEvent {
  kind: "wave_cleared";
  payload: { wave: number };
}
export interface GameOverEvent {
  kind: "game_over";
  payload: { score: number; wave: number; total: number };
}
export interface GameErrorEvent {
  kind: "error";
  payload: { message: string };
}
export type GameEventKind = "ready" | "score" | "wave_cleared" | "game_over" | "error";
export type GameEventPayload =
  | GameReadyEvent
  | GameScoreEvent
  | GameWaveClearedEvent
  | GameOverEvent
  | GameErrorEvent;

// --- app -> game commands ------------------------------------------------------
export interface HelloCommand {
  kind: "hello";
  payload: { playerName: string };
}
export interface SetDifficultyCommand {
  kind: "set_difficulty";
  payload: { level: number };
}
export interface SendWaveCommand {
  kind: "send_wave";
  payload: Record<string, never>;
}
export interface SetTintCommand {
  kind: "set_tint";
  payload: { hex: string };
}
export interface PauseCommand {
  kind: "pause";
  payload: { paused: boolean };
}
export interface ResetCommand {
  kind: "reset";
  payload: Record<string, never>;
}
export type GameCommandKind =
  | "hello"
  | "set_difficulty"
  | "send_wave"
  | "set_tint"
  | "pause"
  | "reset";
export type GameCommandPayload =
  | HelloCommand
  | SetDifficultyCommand
  | SendWaveCommand
  | SetTintCommand
  | PauseCommand
  | ResetCommand;

// --- the visible tape ----------------------------------------------------------
export interface BridgeMessage {
  id: number;
  direction: "in" | "out";
  kind: string;
  payload: unknown;
  ts: number;
}

type Listener = (msg: BridgeMessage) => void;

const listeners = new Set<Listener>();
let nextId = 1;
let registered = false;
let gameEventHandler: ((kind: GameEventKind, payload: unknown) => void) | null = null;

function publish(direction: "in" | "out", kind: string, payload: unknown): BridgeMessage {
  const msg: BridgeMessage = { id: nextId++, direction, kind, payload, ts: Date.now() };
  for (const listener of listeners) listener(msg);
  return msg;
}

/** Subscribe to every bridge message (both directions). Returns unsubscribe. */
export function subscribeBridge(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Register `window.__meyGame` before engine boot. Idempotent for the window
 * object, but the handler is always (re)placed — the latest mounted stage
 * owns `ready`. Safe to call from multiple components/routes.
 */
export function registerGameBridge(onEvent: (kind: GameEventKind, payload: unknown) => void): void {
  gameEventHandler = onEvent;
  if (typeof window === "undefined") return;
  if (registered) return;
  registered = true;
  const w = window as unknown as {
    __meyGame?: { emit: (kind: string, payloadJson: string) => void };
  };
  w.__meyGame = {
    emit: (kind: string, payloadJson: string) => {
      let payload: unknown = null;
      try {
        payload = payloadJson ? JSON.parse(payloadJson) : {};
      } catch {
        payload = { _raw: payloadJson };
      }
      publish("in", kind, payload);
      gameEventHandler?.(kind as GameEventKind, payload);
    },
  };
}

/** Send a command to the game. No-ops (with a log line) when unattached. */
export function sendGameCommand<K extends GameCommandKind>(
  kind: K,
  payload: Extract<GameCommandPayload, { kind: K }>["payload"],
): boolean {
  publish("out", kind, payload);
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    __meyGameReceive?: (kind: string, payloadJson: string) => void;
  };
  if (typeof w.__meyGameReceive !== "function") return false;
  try {
    w.__meyGameReceive(kind, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/** True once the game has registered its receive callback. */
export function isGameAttached(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as { __meyGameReceive?: unknown };
  return typeof w.__meyGameReceive === "function";
}
