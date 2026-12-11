#!/usr/bin/env node
/**
 * commons-candidates — batch Wikimedia Commons candidate review.
 *
 *   node scripts/commons-candidates.mjs "community garden" "volunteers packing"
 *   node scripts/commons-candidates.mjs --file seeds.json [--out sheet.png]
 *
 * Seeds: CLI args are queries (optionally `key=query`); or a JSON file of
 * `{ key, query }` entries (array, or a `{ key: "query" }` map). For every
 * seed this calls the Commons API (generator=search over File: namespace),
 * keeps mime=image/* only, prefers landscape (portrait only fills spare
 * slots), downloads thumbnails, and writes ONE contact-sheet PNG (HTML grid
 * screenshot via headless Chromium, same approach as gen-icons) so a human
 * or agent reviews every candidate in a single image read — instead of
 * hand-looping curl/python per query (the MeyHeroix round-15 cost).
 *
 * Fail-soft: a failing seed (network/API/download) is reported and skipped,
 * never a stack trace. If nothing usable comes back, a report is printed
 * and the exit code is 1. If Chromium is missing, the grid HTML is written
 * next to --out (as .html) and the report says so.
 *
 * Options:
 *   --out <png>          contact-sheet path (default ./commons-candidates.png)
 *   --limit <n>          candidates kept per seed (default 5)
 *   --thumbwidth <px>    thumbnail width requested from Commons (default 320)
 *   --cols <n>           grid columns (default 5)
 *   --file <seeds.json>  seed file instead of CLI queries
 *   --report <path.json> also write the machine-readable report there
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
};
const outPath = opt("--out", join(process.cwd(), "commons-candidates.png"));
const limit = Math.max(1, Number(opt("--limit", "5")) || 5);
const thumbWidth = Math.max(80, Number(opt("--thumbwidth", "320")) || 320);
const cols = Math.max(1, Number(opt("--cols", "5")) || 5);
const reportPath = opt("--report");

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "seed";
}

/* ---- seeds ------------------------------------------------------------- */
function loadSeeds() {
  const file = opt("--file") ?? opt("--seeds");
  if (file) {
    const raw = JSON.parse(readFileSync(file, "utf8"));
    if (Array.isArray(raw)) {
      return raw
        .filter((e) => e && (e.query ?? e.q))
        .map((e) => ({ key: String(e.key ?? slugify(String(e.query ?? e.q))), query: String(e.query ?? e.q) }));
    }
    return Object.entries(raw).map(([key, v]) => ({
      key,
      query: String(typeof v === "string" ? v : v?.query ?? v?.q ?? ""),
    })).filter((s) => s.query);
  }
  return args
    .filter((a, i) => !a.startsWith("--") && (i === 0 || !args[i - 1].startsWith("--")))
    .map((a) => {
      const eq = a.indexOf("=");
      return eq > 0
        ? { key: a.slice(0, eq), query: a.slice(eq + 1) }
        : { key: slugify(a), query: a };
    })
    .filter((s) => s.query);
}

const seeds = loadSeeds();
if (!seeds.length) {
  console.error(
    "usage: node scripts/commons-candidates.mjs <query>... [--out sheet.png] [--limit 5]\n" +
    "       node scripts/commons-candidates.mjs --file seeds.json   (JSON: [{key, query}, ...])",
  );
  process.exit(1);
}

/* ---- Commons API -------------------------------------------------------- */
// Wikimedia requires a descriptive User-Agent; anonymous default UA is throttled.
const UA = "MeyCommonsCandidates/1.0 (citadel/scripts/commons-candidates.mjs; contact: Mey Enterprises)";
const API = "https://commons.wikimedia.org/w/api.php";

async function fetchWithTimeout(url, ms = 20000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { signal: ctrl.signal, headers: { "user-agent": UA, accept: "application/json,image/*" } });
  } finally {
    clearTimeout(timer);
  }
}

async function candidatesFor(seed) {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: seed.query,
    gsrnamespace: "6", // File:
    gsrlimit: String(Math.max(limit * 3, limit)), // over-fetch: mime/landscape filters eat slots
    prop: "imageinfo",
    iiprop: "url|size|mime",
    iiurlwidth: String(thumbWidth),
    format: "json",
    formatversion: "2",
  });
  const res = await fetchWithTimeout(`${API}?${params}`);
  if (!res.ok) throw new Error(`Commons API HTTP ${res.status}`);
  const body = await res.json();
  const pages = body?.query?.pages ?? [];
  const rows = [];
  const rejected = { mime: 0, noImageInfo: 0 };
  for (const page of pages) {
    const ii = page.imageinfo?.[0];
    if (!ii) { rejected.noImageInfo += 1; continue; }
    if (!String(ii.mime ?? "").startsWith("image/")) { rejected.mime += 1; continue; }
    rows.push({
      title: String(page.title ?? "").replace(/^File:/, ""),
      mime: ii.mime,
      width: ii.width ?? null,
      height: ii.height ?? null,
      landscape: ii.width != null && ii.height != null ? ii.width >= ii.height : null,
      thumbUrl: ii.thumburl ?? ii.url ?? null,
      pageUrl: ii.descriptionurl ?? null,
    });
  }
  // Landscape preference: landscape first (stable), then unknown, then portrait.
  const rank = (r) => (r.landscape === true ? 0 : r.landscape === null ? 1 : 2);
  rows.sort((a, b) => rank(a) - rank(b));
  return { kept: rows.slice(0, limit), rejected, total: pages.length };
}

/* ---- thumbnails --------------------------------------------------------- */
async function downloadThumb(url) {
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`thumb HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const type = res.headers.get("content-type")?.split(";")[0] ?? "image/jpeg";
  return `data:${type};base64,${buf.toString("base64")}`;
}

/* ---- contact sheet ------------------------------------------------------ */
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function sheetHtml(groups) {
  const cellW = 232, cellH = 178;
  const sections = groups.map((g) => {
    const cells = g.items.map((it) => `
      <figure style="margin:0;width:${cellW}px">
        <div style="height:130px;display:flex;align-items:center;justify-content:center;background:#8882;overflow:hidden">
          ${it.dataUri ? `<img src="${it.dataUri}" alt="" style="max-width:100%;max-height:130px">` : `<span style="font:12px sans-serif;color:#888">thumb failed</span>`}
        </div>
        <figcaption style="font:11px/1.35 sans-serif;padding:4px 2px;color:#222">
          <div style="font-weight:600;word-break:break-word">${esc(it.title)}</div>
          <div>${it.width ?? "?"}×${it.height ?? "?"} · ${esc(it.mime)} · ${it.landscape ? "landscape" : it.landscape === false ? "portrait" : "size unknown"}${it.portraitFill ? " · portrait-fill" : ""}</div>
        </figcaption>
      </figure>`).join("\n");
    return `
    <section>
      <h2 style="font:600 15px sans-serif;margin:14px 0 6px">${esc(g.key)} <span style="font-weight:400;color:#666">— ${esc(g.query)} (${g.items.length} kept of ${g.total} searched)</span></h2>
      <div style="display:flex;flex-wrap:wrap;gap:10px">${cells || '<p style="font:12px sans-serif;color:#888">no usable candidates</p>'}</div>
    </section>`;
  }).join("\n");
  const rows = groups.reduce((n, g) => n + Math.ceil(Math.max(1, g.items.length) / cols) + 1, 0);
  return {
    html: `<!doctype html><html><head><meta charset="utf-8"></head>
<body style="margin:0;background:#fff;color:#111">
<div style="padding:10px 14px;max-width:${cols * (cellW + 10) + 28}px">
  <h1 style="font:700 18px sans-serif;margin:4px 0 2px">Commons candidates</h1>
  <p style="font:12px sans-serif;color:#666;margin:0">mime=image/* only · landscape preferred · ${limit} per seed · pick by eye, then seed the winner's Commons URL.</p>
  ${sections}
</div></body></html>`,
    width: cols * (cellW + 10) + 28,
    height: Math.max(220, rows * cellH + 120),
  };
}

function findChrome() {
  if (process.env.CHROME_BIN && existsSync(process.env.CHROME_BIN)) return process.env.CHROME_BIN;
  for (const bin of ["chromium", "google-chrome", "chromium-browser"]) {
    try { return execFileSync("which", [bin], { encoding: "utf8" }).trim(); } catch { /* next */ }
  }
  return null;
}

/* ---- run ---------------------------------------------------------------- */
const report = { out: outPath, seeds: [] };
const groups = [];
let failures = 0;

for (const seed of seeds) {
  const entry = { key: seed.key, query: seed.query, kept: [], rejected: null, error: null };
  try {
    const { kept, rejected, total } = await candidatesFor(seed);
    entry.rejected = rejected;
    entry.total = total;
    const items = [];
    for (const cand of kept) {
      let dataUri = null;
      if (cand.thumbUrl) {
        try { dataUri = await downloadThumb(cand.thumbUrl); }
        catch (e) { entry.thumbErrors = [...(entry.thumbErrors ?? []), `${cand.title}: ${e.message}`]; }
      }
      const portraitFill = cand.landscape === false;
      items.push({ ...cand, dataUri: dataUri ? "(embedded)" : null, portraitFill });
      entry.kept.push({ title: cand.title, mime: cand.mime, width: cand.width, height: cand.height, landscape: cand.landscape, thumbUrl: cand.thumbUrl, pageUrl: cand.pageUrl });
      items[items.length - 1]._data = dataUri;
    }
    groups.push({ key: seed.key, query: seed.query, total, items: items.map(({ _data, ...rest }) => ({ ...rest, dataUri: _data })) });
  } catch (e) {
    failures += 1;
    entry.error = e instanceof Error ? e.message : String(e);
  }
  report.seeds.push(entry);
}

const usable = groups.reduce((n, g) => n + g.items.length, 0);
let sheetNote = "no contact sheet (no usable candidates)";
if (usable > 0) {
  const { html, width, height } = sheetHtml(groups);
  const chrome = findChrome();
  if (chrome) {
    const htmlPath = outPath.replace(/\.(png|jpe?g)$/i, "") + ".sheet.html";
    writeFileSync(htmlPath, html);
    try {
      execFileSync(chrome, [
        "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
        `--screenshot=${outPath}`, `--window-size=${width},${height}`, `file://${htmlPath}`,
      ], { stdio: "ignore", timeout: 60000 });
      sheetNote = `contact sheet: ${outPath} (${width}×${height}, ${usable} candidates)`;
    } catch (e) {
      sheetNote = `Chromium screenshot failed (${e.message}) — grid HTML written to ${htmlPath}`;
    }
  } else {
    const htmlPath = outPath.replace(/\.(png|jpe?g)$/i, "") + ".sheet.html";
    writeFileSync(htmlPath, html);
    sheetNote = `no Chromium found — grid HTML written to ${htmlPath} (open it, or set CHROME_BIN and re-run for a PNG)`;
  }
}

/* Printed report — mirrors the JSON sidecar when --report is given. */
console.log(`Commons candidates — ${seeds.length} seed(s), ${usable} usable`);
for (const s of report.seeds) {
  if (s.error) {
    console.log(`✗ ${s.key} (${s.query}): FAILED — ${s.error}`);
    continue;
  }
  console.log(`• ${s.key} (${s.query}): kept ${s.kept.length}/${s.total ?? "?"} searched (rejected mime ${s.rejected?.mime ?? 0}, no-imageinfo ${s.rejected?.noImageInfo ?? 0})`);
  for (const k of s.kept) {
    console.log(`    ${k.landscape === false ? "[portrait-fill]" : "[landscape]"} ${k.title} — ${k.width ?? "?"}×${k.height ?? "?"} ${k.mime}`);
  }
  for (const t of s.thumbErrors ?? []) console.log(`    ! thumb: ${t}`);
}
console.log(sheetNote);
if (reportPath) {
  report.sheet = sheetNote;
  writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");
  console.log(`report: ${reportPath}`);
}
process.exit(usable > 0 ? 0 : 1);
