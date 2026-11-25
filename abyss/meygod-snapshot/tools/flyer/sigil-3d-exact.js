#!/usr/bin/env node
/* MeyGOD 3D sigil EXACT — front-facing, transparent, using same framework/code as /festival/countdown.
   Renders via Next.js route /sigil-3d-export which uses identical SigilModel / lights / Bloom.
   Usage: pnpm exec node scripts/flyer/sigil-3d-exact.js [--size=3000] [--out=assets/sigil-3d-exact.png]
   Uses Playwright + pnpm dev server (auto-starts).
*/

const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const args = process.argv.slice(2);
const value = (n, d) => {
  const a = args.find((x) => x.startsWith(`--${n}=`));
  return a ? a.slice(n.length + 3) : d;
};
const SIZE = parseInt(value("size", "3000"), 10);
const OUT = path.resolve(value("out", path.join(__dirname, "assets", "sigil-3d-exact.png")));
const URL = value("url", "http://localhost:3210/sigil-3d-export");

async function ensureServer() {
  try {
    const r = await fetch(URL, { method: "HEAD" });
    if (r.ok) return null;
  } catch {}
  console.log("Starting pnpm dev -p 3210 ...");
  const proc = spawn("pnpm", ["dev", "-p", "3210"], { stdio: "pipe", detached: false });
  let out = "";
  proc.stdout.on("data", (d) => { out += d.toString(); process.stdout.write(d); });
  proc.stderr.on("data", (d) => process.stderr.write(d));
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    try {
      const r = await fetch(URL, { method: "HEAD" });
      if (r.ok) {
        console.log("Server ready");
        return proc;
      }
    } catch {}
    if (out.includes("Ready in") && out.includes("Local:")) {
      // try once more after ready
      await new Promise((r) => setTimeout(r, 1000));
      try {
        const r = await fetch(URL);
        if (r.ok) return proc;
      } catch {}
    }
  }
  proc.kill();
  throw new Error("dev server failed to start");
}

async function main() {
  let chromium;
  const candidates = [
    "playwright",
    path.join(__dirname, "../../node_modules/playwright"),
    "/home/annekin/workspace/meygod/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright",
  ];
  for (const c of candidates) {
    try {
      chromium = require(c).chromium;
      if (chromium) break;
    } catch {}
  }
  if (!chromium) {
    console.error("playwright not found — pnpm add -D playwright && npx playwright install chromium");
    process.exit(1);
  }

  let serverProc = null;
  try {
    serverProc = await ensureServer();
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }

  console.log(`Capturing EXACT 3D sigil ${SIZE}x${SIZE} from ${URL} -> ${OUT}`);
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const context = await browser.newContext({
    viewport: { width: SIZE, height: SIZE },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto(URL, { waitUntil: "domcontentloaded", timeout: 60000 });
  // wait for hydration + WebGL — canvas is client-only, may take 30s to compile
  console.log("Waiting for canvas...");
  await page.waitForFunction(() => {
    const c = document.querySelector("canvas");
    if (!c) return false;
    const r = c.getBoundingClientRect();
    return r.width > 1000 && r.height > 1000;
  }, null, { timeout: 40000 });
  console.log("Canvas found, waiting for WebGL + Bloom...");
  // let WebGL + Bloom settle (tone mapping + bloom + sparkles)
  await page.waitForTimeout(4000);
  // extra check: ensure canvas has non-zero size and WebGL context
  const info = await page.evaluate(() => {
    const c = document.querySelector("canvas");
    if (!c) return null;
    const rect = c.getBoundingClientRect();
    return { w: rect.width, h: rect.height, ww: c.width, hh: c.height, hasContext: !!c.getContext("webgl") || !!c.getContext("webgl2") };
  });
  console.log(`Canvas info ${JSON.stringify(info)}`);
  if (info && (info.w < 1000 || info.ww < 1000)) {
    console.log("Canvas too small, waiting extra...");
    await page.waitForTimeout(2000);
    const info2 = await page.evaluate(() => {
      const c = document.querySelector("canvas");
      const r = c.getBoundingClientRect();
      return { w: r.width, h: r.height, ww: c.width, hh: c.height };
    });
    console.log(`Canvas info2 ${JSON.stringify(info2)}`);
  }

  // ensure transparent
  await page.evaluate(() => {
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    document.body.style.margin = "0";
  });

  // try to grab WebGL buffer directly (preserves alpha + bloom accurately)
  let dataUrl = null;
  try {
    dataUrl = await page.evaluate(() => {
      const c = document.querySelector("canvas");
      if (!c) return null;
      // force a render tick
      return c.toDataURL("image/png");
    });
  } catch (e) {
    console.log("toDataURL failed, falling back to screenshot", e.message);
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  if (dataUrl && dataUrl.startsWith("data:image/png")) {
    const b64 = dataUrl.split(",")[1];
    fs.writeFileSync(OUT, Buffer.from(b64, "base64"));
    console.log("Wrote via canvas.toDataURL (exact WebGL buffer)");
  } else {
    await page.screenshot({ path: OUT, omitBackground: true, fullPage: false });
    console.log("Wrote via page.screenshot omitBackground");
  }

  await browser.close();
  if (serverProc) {
    console.log("Stopping dev server...");
    serverProc.kill("SIGTERM");
    // give it a moment to exit
    await new Promise((r) => setTimeout(r, 1000));
    try { serverProc.kill("SIGKILL"); } catch {}
  }
  const stat = fs.statSync(OUT);
  console.log(`Wrote ${OUT} (${SIZE}x${SIZE} @2x, ${(stat.size / 1024).toFixed(0)} KB, transparent, EXACT three.js)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
