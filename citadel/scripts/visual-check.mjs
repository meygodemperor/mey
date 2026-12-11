#!/usr/bin/env node
/**
 * visual-check — screenshot-diff gate for theme packs (loop round 8 feature).
 *
 * Captures every theme-check section (pack × mode × section) from the dev
 * showcase via headless Chromium (CDP over the debugging websocket — no
 * new dependencies), diffs each capture against the stored baseline in
 * `.visual/baselines/`, and writes contact sheets + a JSON/console report.
 *
 *   node scripts/visual-check.mjs              # diff vs baselines (exit 1 on drift)
 *   node scripts/visual-check.mjs --update     # (re)capture baselines
 *   node scripts/visual-check.mjs --theme geist --mode light
 *   node scripts/visual-check.mjs --selftest   # offline codec/diff proof
 *
 * Requires: chromium/chrome binary (CHROME_BIN override) and the dev
 * showcase server already running (VISUAL_BASE_URL, default
 * http://localhost:3105). One-server discipline: do not run this while
 * another app dev server is up — the machine won't thank you.
 *
 * Baselines are local working files (.visual/ is gitignored); commit a
 * baseline set deliberately if you want it as a regression gate in git.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync, inflateSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const BASE = process.env.VISUAL_BASE_URL ?? "http://localhost:3105";
const OUT = join(root, ".visual");
const SECTIONS = ["controls", "surfaces", "nav", "patterns", "workbench", "feedback"];

// ---------- PNG codec (8-bit RGB/RGBA, non-interlaced — what Chromium emits) ----------
const CRC_TABLE = (() => {
  const t = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
export function encodePng(pixels, width, height) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const rowBytes = width * 4;
  const raw = Buffer.alloc((rowBytes + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (rowBytes + 1)] = 0;
    pixels.copy(raw, y * (rowBytes + 1) + 1, y * rowBytes, (y + 1) * rowBytes);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
export function decodePng(buf) {
  if (buf[0] !== 137 || buf[1] !== 80) throw new Error("not a PNG");
  let off = 8;
  let width = 0, height = 0, colorType = 6;
  const idats = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8) throw new Error(`unsupported bit depth ${data[8]}`);
      colorType = data[9];
      if (data[12] !== 0) throw new Error("interlaced PNG unsupported");
    } else if (type === "IDAT") idats.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : null;
  if (!channels) throw new Error(`unsupported color type ${colorType}`);
  const raw = inflateSync(Buffer.concat(idats));
  const stride = width * channels;
  const paeth = (a, b, c) => {
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  const out = Buffer.alloc(width * height * 4);
  let prevRow = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const recon = Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const v = raw[rowStart + x];
      const left = x >= channels ? recon[x - channels] : 0;
      const up = prevRow[x];
      const upLeft = x >= channels ? prevRow[x - channels] : 0;
      let r;
      if (filter === 0) r = v;
      else if (filter === 1) r = v + left;
      else if (filter === 2) r = v + up;
      else if (filter === 3) r = v + Math.floor((left + up) / 2);
      else if (filter === 4) r = v + paeth(left, up, upLeft);
      else throw new Error(`unknown PNG filter ${filter}`);
      recon[x] = r & 0xff;
    }
    for (let i = 0; i < width; i++) {
      const so = i * channels, dob = (y * width + i) * 4;
      out[dob] = recon[so];
      out[dob + 1] = recon[so + 1];
      out[dob + 2] = recon[so + 2];
      out[dob + 3] = channels === 4 ? recon[so + 3] : 255;
    }
    prevRow = recon;
  }
  return { pixels: out, width, height };
}
export function diffPngs(aBuf, bBuf, perPixelThreshold = 24) {
  const a = decodePng(aBuf), b = decodePng(bBuf);
  if (a.width !== b.width || a.height !== b.height) {
    return { changedPct: 100, note: `size ${a.width}x${a.height} vs ${b.width}x${b.height}` };
  }
  let changed = 0;
  for (let i = 0; i < a.pixels.length; i += 4) {
    const d = Math.abs(a.pixels[i] - b.pixels[i]) + Math.abs(a.pixels[i + 1] - b.pixels[i + 1]) + Math.abs(a.pixels[i + 2] - b.pixels[i + 2]);
    if (d > perPixelThreshold) changed++;
  }
  const total = a.width * a.height;
  return { changedPct: (changed / total) * 100, changedPixels: changed, totalPixels: total };
}

// ---------- Chromium CDP capture ----------
async function findChrome() {
  if (process.env.CHROME_BIN && existsSync(process.env.CHROME_BIN)) return process.env.CHROME_BIN;
  for (const bin of ["/bin/chromium", "chromium", "google-chrome", "chromium-browser"]) {
    try {
      const { execFileSync } = await import("node:child_process");
      return execFileSync("which", [bin], { encoding: "utf8" }).trim();
    } catch { /* try next */ }
  }
  return null;
}

async function launchSession() {
  const chrome = await findChrome();
  if (!chrome) throw new Error("no chromium/chrome binary found (set CHROME_BIN)");
  const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--remote-debugging-port=0", "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  const wsUrl = await new Promise((resolve, reject) => {
    proc.stderr.on("data", (d) => {
      const m = String(d).match(/ws:\/\/[^\s]+/);
      if (m) resolve(m[0]);
    });
    proc.on("error", reject);
    setTimeout(() => reject(new Error("chromium did not report a debugging websocket")), 15000);
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
  };
  const call = (method, params = {}) => new Promise((resolve) => {
    id += 1;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const { targetId } = await call("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true }).catch(() => ({ sessionId: null }));
  const send = sessionId
    ? (method, params = {}) => new Promise((resolve) => { id += 1; pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params, sessionId })); })
    : call;
  await send("Page.enable");
  await send("Runtime.enable");
  return {
    send,
    async close() { try { ws.close(); } catch {} try { proc.kill("SIGTERM"); } catch {} },
  };
}

async function captureWithChrome(urls) {
  const { send, close } = await launchSession();
  const shots = new Map();
  try {
    await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
    for (const { url, section } of urls) {
      await send("Page.navigate", { url });
      await new Promise((r) => setTimeout(r, 3500));
      if (section) {
        await send("Runtime.evaluate", { expression: `document.querySelector('#${section}')?.scrollIntoView()` });
        await new Promise((r) => setTimeout(r, 900));
      }
      const shot = await send("Page.captureScreenshot", { format: "png" });
      shots.set(url, Buffer.from(shot.data, "base64"));
    }
  } finally {
    await close();
  }
  return shots;
}

/** 390px overflow probe: elements extending past the viewport (the
 * Round 9 phone-PWA homepage shift defect class). */
async function probeOverflow(urls) {
  const { send, close } = await launchSession();
  const results = [];
  try {
    await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    for (const { url, label } of urls) {
      await send("Page.navigate", { url });
      await new Promise((r) => setTimeout(r, 3500));
      const res = await send("Runtime.evaluate", {
        expression: `(() => {
          const vw = document.documentElement.clientWidth;
          const offenders = [];
          for (const el of document.querySelectorAll('*')) {
            const r = el.getBoundingClientRect();
            const over = r.right - vw;
            if (over > 2 && r.width > 0) offenders.push({ over: Math.round(over), tag: el.tagName.toLowerCase(), cls: (el.className && String(el.className).slice(0, 60)) || '' });
          }
          offenders.sort((a, b) => b.over - a.over);
          return { scrollW: document.documentElement.scrollWidth, clientW: vw, top: offenders.slice(0, 5) };
        })()`,
        returnByValue: true,
      });
      const value = res?.result?.value ?? {};
      results.push({ label, ...value, overflow: (value.scrollW ?? 0) > (value.clientW ?? 0) + 1 });
    }
  } finally {
    await close();
  }
  return results;
}

function packsFromManifest() {
  const manifest = readFileSync(join(root, "meymatrix/ui/mey.manifest.mjs"), "utf8");
  const block = manifest.slice(manifest.indexOf("export const themes = {"));
  const packs = [];
  for (const m of block.slice(0, block.indexOf("\n};")).matchAll(/^\s{2}(\w+): \{[^}]*modes: \[([^\]]*)\]/gm)) {
    const modes = [...m[2].matchAll(/"(dark|light)"/g)].map((x) => x[1]);
    if (m[1] !== "base" && modes.length) packs.push({ id: m[1], modes });
  }
  return packs;
}

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};

if (args.includes("--selftest")) {
  const w = 8, h = 4;
  const px = Buffer.alloc(w * h * 4);
  for (let i = 0; i < px.length; i += 4) { px[i] = 200; px[i + 1] = 30; px[i + 2] = 30; px[i + 3] = 255; }
  const a = encodePng(px, w, h);
  const round = decodePng(a);
  console.assert(round.width === w && round.height === h, "roundtrip size");
  console.assert(round.pixels[0] === 200 && round.pixels[1] === 30, "roundtrip bytes");
  const px2 = Buffer.from(px);
  for (let k = 0; k < 8; k++) { px2[k * 4] = 0; px2[k * 4 + 1] = 0; px2[k * 4 + 2] = 200; }
  // Filtered variants: hand-build Sub(1)/Paeth(4) scanlines and decode.
  const filteredPng = (filter) => {
    const raw = Buffer.alloc((w * 4 + 1) * h);
    for (let y = 0; y < h; y++) {
      raw[y * (w * 4 + 1)] = filter;
      for (let x = 0; x < w * 4; x++) {
        const cur = px[y * w * 4 + x];
        const left = x >= 4 ? px[y * w * 4 + x - 4] : 0;
        const up = y > 0 ? px[(y - 1) * w * 4 + x] : 0;
        const upLeft = y > 0 && x >= 4 ? px[(y - 1) * w * 4 + x - 4] : 0;
        let pred = 0;
        if (filter === 1) pred = left;
        else if (filter === 4) {
          const pp = left + up - upLeft, pa = Math.abs(pp - left), pb = Math.abs(pp - up), pc = Math.abs(pp - upLeft);
          pred = pa <= pb && pa <= pc ? left : pb <= pc ? up : upLeft;
        }
        raw[y * (w * 4 + 1) + 1 + x] = (cur - pred) & 0xff;
      }
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
  };
  for (const f of [0, 1, 4]) {
    const dec = decodePng(f === 0 ? a : filteredPng(f));
    if (!dec.pixels.equals(px)) { console.log(`selftest FAIL filter ${f}`); process.exit(1); }
  }
  console.log("selftest: filters 0/1/4 decode ok");
  const d = diffPngs(a, encodePng(px2, w, h));
  console.log(`selftest: roundtrip ok, diff ${d.changedPct.toFixed(1)}% (expect 25.0)`);
  if (Math.abs(d.changedPct - 25) > 0.01) process.exit(1);
  console.log("visual-check selftest PASS");
  process.exit(0);
}

if (args.includes("--overflow")) {
  const packs = packsFromManifest();
  const jobs = [];
  for (const pack of packs) for (const mode of pack.modes) jobs.push({ label: `${pack.id}:${mode}`, url: `${BASE}/showcase/theme-check?theme=${pack.id}&mode=${mode}&shot=1` });
  console.log(`overflow probe: ${jobs.length} pages at 390px`);
  const results = await probeOverflow(jobs);
  let bad = 0;
  for (const r of results) {
    console.log(`${r.overflow ? "✗" : "✓"} ${r.label} scrollW=${r.scrollW} clientW=${r.clientW}${r.top?.length ? " offenders: " + r.top.map((o) => `<${o.tag}> +${o.over}px`).join(", ") : ""}`);
    if (r.overflow) bad += 1;
  }
  process.exit(bad ? 1 : 0);
}

const update = args.includes("--update");
const onlyTheme = opt("--theme");
const onlyMode = opt("--mode");
const threshold = Number(opt("--threshold") ?? 2);
const packs = packsFromManifest().filter((p) => !onlyTheme || p.id === onlyTheme);
const jobs = [];
for (const pack of packs) {
  for (const mode of pack.modes) {
    if (onlyMode && mode !== onlyMode) continue;
    for (const section of SECTIONS) {
      jobs.push({ pack: pack.id, mode, section, url: `${BASE}/showcase/theme-check?theme=${pack.id}&mode=${mode}&shot=1#${section}` });
    }
  }
}
console.log(`visual-check: ${jobs.length} captures (update=${update}, threshold=${threshold}%)`);
const shots = await captureWithChrome(jobs.map((j) => ({ url: j.url, section: j.section })));
mkdirSync(join(OUT, "baselines"), { recursive: true });
mkdirSync(join(OUT, "runs"), { recursive: true });
const runStamp = new Date().toISOString().replace(/[:.]/g, "-");
const results = [];
let failures = 0;
for (const job of jobs) {
  const key = `${job.pack}-${job.mode}-${job.section}`;
  const png = shots.get(job.url);
  const baselinePath = join(OUT, "baselines", `${key}.png`);
  if (update) {
    writeFileSync(baselinePath, png);
    results.push({ ...job, status: "baseline-written" });
    continue;
  }
  if (!existsSync(baselinePath)) {
    results.push({ ...job, status: "no-baseline", note: "run with --update to create" });
    failures += 1;
    continue;
  }
  const diff = diffPngs(readFileSync(baselinePath), png);
  const drift = diff.changedPct > threshold;
  if (drift) failures += 1;
  results.push({ ...job, status: drift ? "DRIFT" : "ok", changedPct: Number(diff.changedPct.toFixed(3)), note: diff.note ?? "" });
  if (drift) writeFileSync(join(OUT, "runs", `${runStamp}-${key}.png`), png);
}
for (const r of results) {
  console.log(`${r.status === "ok" || r.status === "baseline-written" ? "✓" : "✗"} ${r.pack} ${r.mode} ${r.section}${r.changedPct !== undefined ? ` — ${r.changedPct}% changed` : ""}${r.note ? ` (${r.note})` : ""}`);
}
writeFileSync(join(OUT, "runs", `${runStamp}-report.json`), JSON.stringify(results, null, 2));
console.log(`\nvisual-check: ${failures} failing section(s). Report: .visual/runs/${runStamp}-report.json`);
process.exit(failures ? 1 : 0);
