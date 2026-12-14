#!/usr/bin/env node
/**
 * foundry-render — deterministic multi-angle screenshots of a character.
 * App tooling (NOT agent-run verification): drives the /render route in
 * headless Chromium and writes shots/<character>/<iter>/*.png + manifest.
 *
 *   npm run foundry:render -- --character stock-hero [--iter 004]
 *       [--angles front,side,back,three-quarter] [--port 3129] [--out DIR]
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

const character = opt("--character", "stock-hero");
const angles = opt("--angles", "front,side,back,three-quarter")
  .split(",")
  .map((a) => a.trim())
  .filter(Boolean);
const iter =
  opt("--iter") ??
  new Date().toISOString().replace(/[:.]/g, "-").replace("T", "_").slice(0, 19);

// Port: explicit flag > env > the app's dev script (--port NNNN).
let port = opt("--port", process.env.FOUNDRY_PORT);
if (!port) {
  const pkg = JSON.parse(
    await readFile(join(appDir, "package.json"), "utf8"),
  );
  port = pkg.scripts?.dev?.match(/--port\s+(\d+)/)?.[1] ?? "3129";
}

const outDir =
  opt("--out") ?? join(appDir, "shots", character, iter);
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const context = await browser.newContext({
    viewport: { width: 1024, height: 1024 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  for (const angle of angles) {
    const url = `http://localhost:${port}/render?character=${encodeURIComponent(character)}&angle=${encodeURIComponent(angle)}`;
    await page.goto(url, { waitUntil: "load", timeout: 60000 });
    await page.waitForFunction(() => window.__foundryReady, null, {
      timeout: 60000,
    });
    await page.waitForTimeout(250);
    const file = join(outDir, `${angle}.png`);
    await page.screenshot({ path: file });
    console.log(`✓ ${file}`);
  }
  await context.close();
} finally {
  await browser.close();
}

const manifest = {
  character,
  iter,
  angles,
  port: Number(port),
  ts: new Date().toISOString(),
};
await writeFile(
  join(outDir, "manifest.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log(`✓ ${join(outDir, "manifest.json")}`);
