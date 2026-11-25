/** Font gate — the GOD fix.
 * Konva measures text at draw time, so drawing before the display face
 * arrives bakes fallback metrics forever. Every canvas surface waits on
 * `ensureMakerFonts()` (explicit loads, not just `fonts.ready`, which only
 * covers already-used faces). Ruthless Wreckin + Noto Devanagari load via
 * bundled `?url` imports so preview, canvas, and export share one file;
 * fontsource CSS covers the rest.
 */
import ruthlessUrl from "@meygod/core/fonts/RuthlessWreckinOne-7YlK.ttf?url";
import notoUrl from "@meygod/core/fonts/NotoSansDevanagari-Regular.ttf?url";

export const GOD_FAMILY = "Ruthless Wreckin";
export const GLYPH_FAMILY = "Noto Sans Devanagari";

let gate: Promise<void> | null = null;
let status: "pending" | "loading" | "ready" | "failed" = "pending";
const listeners = new Set<(s: typeof status) => void>();

export function fontStatus(): typeof status {
  return status;
}

export function onFontStatus(fn: (s: typeof status) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function setStatus(s: typeof status): void {
  status = s;
  listeners.forEach((fn) => fn(s));
}

async function loadFace(family: string, url: string, probe: string): Promise<void> {
  try {
    const face = new FontFace(family, `url(${url}) format("truetype")`, {
      weight: "400",
      style: "normal",
    });
    document.fonts.add(face);
    await face.load();
  } catch {
    // Fall back to the CSS @font-face in theme.css (same file, same family).
  }
  await document.fonts.load(`400 100px "${family}"`, probe);
}

export function ensureMakerFonts(): Promise<void> {
  if (gate) return gate;
  setStatus("loading");
  gate = (async () => {
    try {
      await Promise.all([
        loadFace(GOD_FAMILY, ruthlessUrl, "GOD"),
        loadFace(GLYPH_FAMILY, notoUrl, "म"),
        document.fonts.load('700 100px "Chakra Petch"', "Mey"),
        document.fonts.load('300 100px "Rajdhani"', "ARISE"),
        document.fonts.load('400 100px "Space Grotesk"', "Hero"),
        document.fonts.load('400 100px "Space Mono"', "01"),
      ]);
      await document.fonts.ready;
      setStatus("ready");
    } catch {
      setStatus("failed");
    }
  })();
  return gate;
}
