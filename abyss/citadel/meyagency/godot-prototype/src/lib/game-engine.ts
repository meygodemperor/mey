"use client";

/**
 * game-engine — loads the Godot web runtime and boots Ember Forge
 * into a React-owned canvas.
 *
 * Build output (from scripts/export-web.sh) lives at /game/build/:
 * index.js (the loader, defines window.Engine), index.wasm, index.pck.
 */

export const GAME_BASE = "/game/build";
export const GAME_EXECUTABLE = `${GAME_BASE}/index`;
export const GAME_MAIN_PACK = `${GAME_BASE}/index.pck`;
export const GAME_LOADER = `${GAME_BASE}/index.js`;

/**
 * Fit the canvas backing store to its stage element (times device pixel
 * ratio for crisp rendering). Display size stays pure CSS (absolute
 * inset-0), so measuring never feeds back into layout — no observer loops.
 */
export function fitCanvasToStage(canvas: HTMLCanvasElement): void {
  const host = canvas.parentElement;
  if (!host) return;
  const rect = host.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(2, Math.round(rect.width * dpr));
  const h = Math.max(2, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

interface GodotEngineInstance {
  startGame: (override?: Record<string, unknown>) => Promise<void>;
  requestQuit: () => void;
}

interface GodotEngineClass {
  new (config: Record<string, unknown>): GodotEngineInstance;
  load: (basePath: string) => Promise<void>;
  unload: () => void;
  isWebGLAvailable: () => boolean;
}

declare global {
  interface Window {
    Engine?: GodotEngineClass;
  }
}

let loaderPromise: Promise<GodotEngineClass> | null = null;
let prefetchStarted = false;

/** Inject the loader script once. Rejects when the build is absent. */
export function ensureLoaderLoaded(): Promise<GodotEngineClass> {
  if (typeof window === "undefined") return Promise.reject(new Error("No window."));
  if (window.Engine) return Promise.resolve(window.Engine);
  if (loaderPromise) return loaderPromise;
  loaderPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GAME_LOADER;
    script.async = true;
    script.onload = () => {
      if (window.Engine) resolve(window.Engine);
      else {
        loaderPromise = null;
        reject(new Error("Engine loader did not define window.Engine."));
      }
    };
    script.onerror = () => {
      loaderPromise = null;
      reject(new Error("Game build not found — run scripts/export-web.sh."));
    };
    document.head.appendChild(script);
  });
  return loaderPromise;
}

/**
 * Warm the runtime while the player is elsewhere: load the script and
 * compile the wasm in the background. Safe to call repeatedly.
 */
export function prefetchGame(): void {
  if (prefetchStarted || typeof window === "undefined") return;
  prefetchStarted = true;
  const warm = () => {
    ensureLoaderLoaded()
      .then((Engine) => Engine.load(GAME_EXECUTABLE).catch(() => undefined))
      .catch(() => undefined);
  };
  const ric = (window as unknown as {
    requestIdleCallback?: (cb: () => void) => void;
  }).requestIdleCallback;
  if (typeof ric === "function") ric(warm);
  else window.setTimeout(warm, 3330);
}

export interface StartedGame {
  engine: GodotEngineInstance;
  quit: () => void;
}

/**
 * Boot the game into `canvas`. The canvas element is React-owned.
 *
 * Resize policy (who sizes the canvas backing store):
 * - 0 ("None", default): the engine never touches canvas size or style.
 *   Use when the canvas is smaller than the window (in-page stage) and size
 *   it from the element yourself via fitCanvasToStage.
 * - 2 ("Adaptive"): the engine tracks the browser window itself. Use only
 *   when the canvas IS the window (fullscreen page) — anywhere else it
 *   overflows its stage and gets clipped.
 */
export async function startGame(
  canvas: HTMLCanvasElement,
  opts?: {
    resizePolicy?: 0 | 2;
    onProgress?: (current: number, total: number) => void;
    onPrintError?: (message: string) => void;
  },
): Promise<StartedGame> {
  const Engine = await ensureLoaderLoaded();
  const engine = new Engine({
    executable: GAME_EXECUTABLE,
    mainPack: GAME_MAIN_PACK,
    canvas,
    canvasResizePolicy: opts?.resizePolicy ?? 0,
    focusCanvasOnStart: false,
  });
  await engine.startGame({
    onProgress: opts?.onProgress,
    onPrint: undefined,
    onPrintError: (...args: unknown[]) => {
      opts?.onPrintError?.(args.map((a) => String(a)).join(" "));
    },
  });
  return {
    engine,
    quit: () => {
      try {
        engine.requestQuit();
      } catch {
        /* already gone */
      }
    },
  };
}
