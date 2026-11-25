/** Seeded matrix-rain sim — the same tick function drives the Konva preview
 * canvas and (later) headless export, so identical JSON + tick = identical
 * pixels. No Math.random(), no wall-clock inside the sim. */

export interface RainParams {
  seed: number;
  density: number;
  speed: number;
  charset: string;
}

export interface RainColumn {
  y: number;
  speed: number;
  chars: string[];
  length: number;
}

export interface RainState {
  cols: RainColumn[];
  tick: number;
  rngState: number;
}

/** mulberry32 stream with explicit state (save/restore friendly). */
export function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function next(state: { t: number }): number {
  state.t = (state.t + 0x6d2b79f5) >>> 0;
  let x = Math.imul(state.t ^ (state.t >>> 15), state.t | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
}

export function initRain(
  params: RainParams,
  colCount: number,
  seedKey = "maker"
): RainState {
  const s = { t: (params.seed >>> 0 || hashSeed(seedKey)) >>> 0 };
  const chars = params.charset.split("");
  const cols: RainColumn[] = Array.from({ length: colCount }, () => ({
    y: Math.floor(next(s) * -50),
    speed: params.speed * (0.5 + next(s) * 0.5),
    chars: Array.from(
      { length: 25 },
      () => chars[Math.floor(next(s) * chars.length)]
    ),
    length: 15 + Math.floor(next(s) * 15),
  }));
  return { cols, tick: 0, rngState: s.t };
}

export function stepRain(state: RainState, params: RainParams): void {
  const s = { t: state.rngState };
  for (const c of state.cols) {
    c.y += c.speed;
    if (c.y > 60 && next(s) > 0.975) {
      c.y = 0;
      if (next(s) < params.density) {
        c.speed = params.speed * (0.5 + next(s) * 0.5);
      }
    }
  }
  state.rngState = s.t;
  state.tick += 1;
}
