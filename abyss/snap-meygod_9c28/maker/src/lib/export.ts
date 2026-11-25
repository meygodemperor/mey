/** PNG export — composes rain canvas under the Konva stage snapshot at the
 * document's own pixel size, downloads the file, and returns the sidecar
 * JSON for the GIMP handoff (`{asset}-{preset}-{ts}-{shortHash}`). */
import type { MakerDoc } from "./project";

export interface MakerSidecar {
  title: string;
  preset: string;
  w: number;
  h: number;
  exportedAt: string;
  layers: number;
  shaShort: string;
  file: string;
}

async function shaShortOf(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(digest)]
    .slice(0, 4)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export interface ThreeGrab {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
}

export async function exportPNG(
  doc: MakerDoc,
  stageDataUrl: string,
  rainCanvas: HTMLCanvasElement | null,
  three: ThreeGrab[] = []
): Promise<MakerSidecar> {
  const { w, h } = doc.canvas;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d")!;

  if (doc.canvas.bg) {
    ctx.fillStyle = doc.canvas.bg;
    ctx.fillRect(0, 0, w, h);
  }
  if (rainCanvas) ctx.drawImage(rainCanvas, 0, 0, w, h);
  for (const t of three) ctx.drawImage(t.canvas, t.x, t.y, t.w, t.h);

  const stageImg = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = stageDataUrl;
  });
  ctx.drawImage(stageImg, 0, 0, w, h);

  const blob = await new Promise<Blob>((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/png")
  );
  const shaShort = await shaShortOf(blob);
  const stamp = new Date().toISOString().replace(/[:.]/g, "").slice(0, 15) + "Z";
  const slug = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 32) || "asset";
  const file = `${slug}-${doc.preset}-${stamp}-${shaShort}.png`;

  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);

  return {
    title: doc.title,
    preset: doc.preset,
    w,
    h,
    exportedAt: new Date().toISOString(),
    layers: doc.layers.length,
    shaShort,
    file,
  };
}
