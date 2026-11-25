"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  registerGameBridge,
  sendGameCommand,
  type GameEventKind,
} from "@/lib/game-bridge";
import { startGame, fitCanvasToStage } from "@/lib/game-engine";

export type BootStatus = "booting" | "playing" | "missing";

/**
 * useEngineBoot — own a canvas and keep a Godot engine booted into it.
 *
 * - Sizes the backing store from the stage element before boot (the engine
 *   never sizes the canvas itself — policy None).
 * - Reboots (debounced) when the stage's size settles somewhere new, so any
 *   viewport or aspect change is picked up. The Godot window only follows
 *   the canvas size at boot, which is why a live resize needs a reboot.
 * - Announces `ready` by sending `hello` with the current player name.
 *
 * Shared by the showcase stage and the fullscreen page so both behave
 * identically at any aspect ratio.
 */
export function useEngineBoot(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  getPlayerName: () => string,
  opts?: { adaptive?: boolean },
): { status: BootStatus; note: string | null } {
  const [status, setStatus] = useState<BootStatus>("booting");
  const [note, setNote] = useState<string | null>(null);
  const quitRef = useRef<(() => void) | null>(null);
  const seqRef = useRef(0);
  const nameGetterRef = useRef(getPlayerName);
  nameGetterRef.current = getPlayerName;

  const handleEvent = useCallback((kind: GameEventKind) => {
    if (kind === "ready") {
      setStatus("playing");
      setNote(null);
      sendGameCommand("hello", { playerName: nameGetterRef.current() || "a nameless smith" });
    }
  }, []);

  const boot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const my = ++seqRef.current;
    setNote(null);
    quitRef.current?.();
    quitRef.current = null;
    // Manual sizing only makes sense with policy None. Under Adaptive the
    // engine tracks the window itself — and the ResizeObserver below stays
    // quiet because the host element never changes size.
    if (!opts?.adaptive) fitCanvasToStage(canvas);
    void startGame(canvas, {
      resizePolicy: opts?.adaptive ? 2 : 0,
      onPrintError: (message) => {
        if (my === seqRef.current) setNote(message);
      },
    })
      .then((started) => {
        if (my !== seqRef.current) {
          started.quit();
          return;
        }
        quitRef.current = started.quit;
      })
      .catch((err: unknown) => {
        if (my !== seqRef.current) return;
        setStatus("missing");
        setNote(err instanceof Error ? err.message : "The game could not start.");
      });
  }, [canvasRef]);

  useEffect(() => {
    registerGameBridge(handleEvent);
    boot();
    // Reboot when the stage settles at a new size (debounced — a drag
    // produces one reboot at the end, not one per pixel).
    const host = canvasRef.current?.parentElement;
    if (!host) return;
    const key = () => {
      const r = host.getBoundingClientRect();
      return `${Math.round(r.width)}x${Math.round(r.height)}`;
    };
    let last = key();
    let timer: number | undefined;
    const observer = new ResizeObserver(() => {
      const next = key();
      if (next === last) return;
      last = next;
      window.clearTimeout(timer);
      timer = window.setTimeout(boot, 600);
    });
    observer.observe(host);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      seqRef.current++;
      quitRef.current?.();
      quitRef.current = null;
    };
  }, [boot, canvasRef, handleEvent]);

  return { status, note };
}
