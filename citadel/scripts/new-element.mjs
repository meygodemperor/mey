#!/usr/bin/env node
/**
 * Scaffold a new Mey core element — all registrations + test pins in one
 * pass (round 11 F9: hand-editing six files + five test pins was the
 * recurring tax). Geometry stays yours to design.
 *
 *   node scripts/new-element.mjs <id> --label <Label> --accent <#rrggbb>
 *        [--glyph "<stroke path>"] [--foreground <#rrggbb>]
 *
 * Writes: elements.ts union+meta, emblems/<id>.ts (skeleton, refuses
 * overwrite), emblems/index.ts, glyphs/paths.ts, gateway seatless,
 * builtin generic theme, fonts.ts ELEMENT_FONTS, and test pins
 * (elements/brand/gateway/glyph).
 * Then prints the manual remainder (geometry, seating, verification).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ui = join(root, "meymatrix/ui");
const args = process.argv.slice(2);
const id = args.find((a) => !a.startsWith("--"));
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const label = opt("--label");
const accent = opt("--accent");
const glyph = opt("--glyph", "");
const foreground = opt("--foreground", "#ffffff");
if (!id || !/^[a-z][a-z0-9-]*$/.test(id) || !label || !/^#[0-9a-fA-F]{6}$/.test(accent ?? "")) {
  console.error('usage: node scripts/new-element.mjs <id> --label <Label> --accent <#rrggbb> [--glyph "<path>"] [--foreground <#rrggbb>]');
  process.exit(1);
}

function edit(rel, old, next, count = 1) {
  const path = join(ui, rel);
  const s = readFileSync(path, "utf8");
  if (s.count?.(old) !== undefined) { /* noop */ }
  const c = s.split(old).length - 1;
  if (c !== count) { console.error(`✗ ${rel}: expected ${count} match(es), found ${c} for ${JSON.stringify(old.slice(0, 60))}`); process.exit(1); }
  writeFileSync(path, s.replace(old, next));
  console.log(`✓ ${rel}`);
}

// 1) elements.ts — union member + meta entry
{
  const path = join(ui, "src/elements.ts");
  const s = readFileSync(path, "utf8");
  if (s.includes(`"${id}"`)) { console.error(`✗ element "${id}" already registered`); process.exit(1); }
  // Union tail: semicolon-optional (round 13 teardown left `| "ember"`
  // unterminated, so a `";"`-requiring regex died here). Take the LAST
  // member of the MeyCoreElement block whether or not it ends with `;`.
  const typeStart = s.indexOf("export type MeyCoreElement");
  const blockEnd = typeStart >= 0 ? s.indexOf("\n\n", typeStart) : -1;
  if (typeStart < 0 || blockEnd < 0) { console.error("✗ cannot locate MeyCoreElement union tail"); process.exit(1); }
  const block = s.slice(typeStart, blockEnd);
  const members = [...block.matchAll(/\n {2}\| "[a-z][a-z0-9-]*";?/g)];
  if (!members.length) { console.error("✗ cannot locate MeyCoreElement union tail"); process.exit(1); }
  const tail = members[members.length - 1][0];
  let out = s.slice(0, typeStart) + block.replace(tail, `${tail.replace(/;$/, "")}\n  | "${id}";`) + s.slice(blockEnd);
  const arrIdx = out.indexOf("export const ELEMENTS");
  const endIdx = out.indexOf("\n];", arrIdx);
  if (arrIdx < 0 || endIdx < 0) { console.error("✗ cannot locate ELEMENTS array end"); process.exit(1); }
  out = out.slice(0, endIdx) + `\n  { id: "${id}", label: "${label}", accent: "${accent}" },` + out.slice(endIdx);
  writeFileSync(path, out);
  console.log("✓ src/elements.ts");
}

// 2) emblem skeleton (refuse overwrite)
{
  const path = join(ui, `src/emblems/${id}.ts`);
  if (existsSync(path)) { console.error(`✗ ${path} exists — refusing overwrite`); process.exit(1); }
  writeFileSync(path, `/** ${id} emblem surround — TODO: hand-author in shared-frame coords
 * (eye spans x -111..111, y -59..59; reuse air VIEW_BOX exactly).
 * Winding: inner holes must reverse winding or use fill-rule evenodd.
 * Arc guardrail (round 13): circle arcs MUST use ABSOLUTE endpoints a
 * full diameter apart — e.g. "M -126 0 A 126 126 0 1 0 126 0 A 126 126
 * 0 1 0 -126 0 Z". Relative endpoints whose distance is not the
 * diameter make the renderer auto-scale the radii into an off-centre
 * disc. Generate circles/rings with scripts/emblem-shapes.mjs
 * (circlePath(r, sweep) / ringPath(rOuter, rInner)) instead of
 * hand-writing arc commands.
 * Geometry only; the accent lives in elements.ts. */
export const SHAPE_D = "M -150 -84 L 150 -84 L 150 84 L -150 84 Z M -118 -52 L -118 52 L 118 52 L 118 -52 Z M -70 104 L 160 104 L 160 126 L -70 126 Z" as const;
export const VIEW_BOX = "-225.649 -304.682 451.298 609.363" as const;
export const TIGHT_VIEW_BOX = "-150 -90 300 180" as const;
`);
  console.log(`✓ src/emblems/${id}.ts (skeleton — design the real surround)`);
}

// 3) emblems/index.ts — import after the LAST `from "./<something>"`
// emblem import line (never anchor on one element's hardcoded import —
// round 14: emberShape anchoring went stale the moment quill landed
// after it), then the spec entry after the last spec line.
{
  const path = join(ui, "src/emblems/index.ts");
  const lines = readFileSync(path, "utf8").split("\n");
  let lastIdx = -1;
  lines.forEach((line, i) => { if (/from "\.\//.test(line)) lastIdx = i; });
  if (lastIdx < 0) { console.error("✗ cannot locate emblem import lines in src/emblems/index.ts"); process.exit(1); }
  lines.splice(lastIdx + 1, 0, `import { SHAPE_D as ${id}Shape, VIEW_BOX as ${id}Box, TIGHT_VIEW_BOX as ${id}Tight } from "./${id}";`);
  writeFileSync(path, lines.join("\n"));
  console.log("✓ src/emblems/index.ts (import)");
}
{
  const path = join(ui, "src/emblems/index.ts");
  const s = readFileSync(path, "utf8");
  const m = s.match(/\n( {2}[a-z]+: spec\("[a-z]+", [a-z]+Shape, [a-z]+Box, [a-z]+Tight\)(?:, [a-z]+Parts)?,)\n\};/);
  if (!m) { console.error("✗ cannot locate EMBLEMS record tail"); process.exit(1); }
  writeFileSync(path, s.replace(m[0], `${m[1]}\n  ${id}: spec("${id}", ${id}Shape, ${id}Box, ${id}Tight),\n};`));
  console.log("✓ src/emblems/index.ts (spec entry)");
}

// 4) glyphs/paths.ts — insert before glyphSpec function (last record entry)
{
  const path = join(ui, "src/glyphs/paths.ts");
  const s = readFileSync(path, "utf8");
  const anchor = "\n};\n\nexport function glyphSpec";
  if (!s.includes(anchor)) { console.error("✗ cannot locate GLYPHS record end"); process.exit(1); }
  writeFileSync(path, s.replace(anchor, `\n  ${id}: ${JSON.stringify(glyph)},${anchor}`));
  console.log("✓ src/glyphs/paths.ts");
}

// 5) gateway seatless (default; seating is a manual design decision)
{
  const path = join(ui, "src/gateway/elements.ts");
  const s = readFileSync(path, "utf8");
  const m = s.match(/export const GATEWAY_SEATLESS[^=]*= \[([^\]]*)\];/);
  if (!m) { console.error("✗ cannot locate GATEWAY_SEATLESS"); process.exit(1); }
  writeFileSync(path, s.replace(m[0], m[0].replace(/\];$/, `, "${id}"];`)));
  console.log("✓ src/gateway/elements.ts seatless");
}

// 6) builtin generic theme entry before the neutral fallback
edit("src/brand/builtin.ts",
  "\n};\n\n/** Neutral fallback",
  `\n  ${id}: generic("${id}", "${label}", "${accent}", "${foreground}"),\n};\n\n/** Neutral fallback`);

// 6b) fonts.ts — ELEMENT_FONTS entry (round 12: hand-discovered via grep)
edit("src/brand/fonts.ts",
  "\n};\n\n/** An element's font map.",
  `\n  ${id}: GENERIC_FONTS,\n};\n\n/** An element's font map.`);

// 7) test pins (counts derived from current values)
function bumpCount(rel, regex, listInsertAfter) {
  const path = join(ui, rel);
  const s = readFileSync(path, "utf8");
  if (!regex.test(s)) { console.log(`! ${rel}: count pin not found — update by hand`); return; }
  regex.lastIndex = 0;
  let out = s.replace(regex, (m, pre, num) => `${pre}${Number(num) + 1})`);
  if (listInsertAfter) {
    const idx = out.indexOf(listInsertAfter);
    if (idx >= 0) out = out.slice(0, idx + listInsertAfter.length) + ` "${id}",` + out.slice(idx + listInsertAfter.length);
  }
  writeFileSync(path, out);
  console.log(`✓ ${rel} pins`);
}
bumpCount("test/elements.test.ts", /(toHaveLength\()(\d+)(\))/g, '"ember",');
bumpCount("test/elements.test.ts", /(size\)\.toBe\()(\d+)(\))/g);
bumpCount("test/brand.test.ts", /(toHaveLength\()(\d+)(\))/g);
edit("test/gateway.test.ts",
  /expect\(GATEWAY_SEATLESS\)\.toEqual\(\[([^\]]*)\]\);/.exec(readFileSync(join(ui, "test/gateway.test.ts"), "utf8"))?.[0] ?? "",
  (readFileSync(join(ui, "test/gateway.test.ts"), "utf8").match(/expect\(GATEWAY_SEATLESS\)\.toEqual\(\[([^\]]*)\]\);/)?.[0].replace(/\]\)/, `, "${id}"])`) ?? ""));
if (glyph) {
  const path = join(ui, "test/glyph.test.tsx");
  const s = readFileSync(path, "utf8");
  const idx = s.indexOf('"ember",');
  if (idx >= 0) { writeFileSync(path, s.slice(0, idx + 8) + ` "${id}",` + s.slice(idx + 8)); console.log("✓ test/glyph.test.tsx drawn list"); }
}

console.log(`
Next (manual):
  1. Design the real surround in src/emblems/${id}.ts (skeleton rings now).
  2. If it should sit in the mandala: seat it in src/gateway/elements.ts
     GATEWAY_SEATS and remove it from GATEWAY_SEATLESS (+ gateway test).
  3. Voice it: author its pack (mey_theme_draft crib=…), then replace the
     generic() builtin entry with themedTokens + PACK_LEGACY_TOKENS spread.
  4. Verify: pnpm --filter @meymatrix/ui gen && typecheck && test`);
