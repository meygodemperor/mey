#!/usr/bin/env node
/**
 * foundry:poster — cinematic single-frame hero poster via /poster.
 * Presentation only (never a scoring surface): 3-point lights, AgX,
 * ground shadow, HTML MeyEye lockup composited by the page itself.
 * Fixed 4:5 frame (1000x1250 CSS px @ DPR 2 = 2000x2500 PNG).
 *
 *   npm run foundry:poster -- --character <slug> [--bg earth] [--out DIR]
 */
import { chromium } from "playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};

const character = opt("--character", "god-emperor");
const bg = opt("--bg", "earth");
let port = opt("--port", process.env.FOUNDRY_PORT);
if (!port) {
  const pkg = JSON.parse(await readFile(join(appDir, "package.json"), "utf8"));
  port = pkg.scripts?.dev?.match(/--port\s+(\d+)/)?.[1] ?? "3129";
}
const outDir = opt("--out") ?? join(appDir, "shots", character, "poster");
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const context = await browser.newContext({
    viewport: { width: 1000, height: 1250 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  const url = `http://localhost:${port}/poster?character=${encodeURIComponent(character)}&bg=${encodeURIComponent(bg)}`;
  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => window.__foundryReady, null, { timeout: 60000 });
  const poster = await page.evaluate(() => window.__foundryPoster ?? null);
  await page.waitForTimeout(300);
  const file = join(outDir, "poster.png");
  await page.screenshot({ path: file });
  console.log(`✓ ${file}`);
  const manifest = {
    character,
    bg,
    route: "/poster",
    toneMapping: "AgX",
    lights: ["key", "fill", "rim"],
    viewportCss: [1000, 1250],
    dpr: 2,
    posterSignal: poster,
    ts: new Date().toISOString(),
  };
  await writeFile(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log(`✓ ${join(outDir, "manifest.json")}`);
  await context.close();
} finally {
  await browser.close();
}
