#!/usr/bin/env node
/**
 * Scaffold a new Mey app from templates/app.
 *
 *   node scripts/new-app.mjs <slug> [--theme <pack>] [--dir <name>] [--workbench] [--appmap] [--seat]
 *
 * <slug> is the bare name without the Mey prefix (e.g. `hero` -> dir
 * `meyhero`, package `@meyhero/app`, display `MeyHero`). Steps:
 *   1. copy templates/app to citadel/<dir> (refuses if it exists)
 *   2. allocate the next free odd port (>= 3113) from package.json dev scripts
 *   3. replace MeyTemplate/meytemplate/@meytemplate tokens + port + theme
 *   4. add the workspace member, a projects.tsv row, and a dev:<slug> script
 *
 * Does NOT run pnpm install — do that next, then `pnpm dev:<slug>`.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { installSeat } from "./seat-install.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const args = process.argv.slice(2);
const slugArg = args.find((a) => !a.startsWith("--"));
const themeArg = args.includes("--theme") ? args[args.indexOf("--theme") + 1] : "porcelain";
const workbench = args.includes("--workbench");
const appmap = args.includes("--appmap");
const seat = args.includes("--seat");
if (workbench && appmap) {
  console.error("✗ --workbench and --appmap are different shells — pick one.");
  process.exit(1);
}
if (seat && (workbench || appmap)) {
  console.error("✗ --seat installs its own AppShell (AppSeatNav) — pick one shell variant: --seat, --workbench, or --appmap.");
  process.exit(1);
}
const { themes: PACKS } = await import(join(root, "meymatrix/ui/mey.manifest.mjs"));
if (!PACKS[themeArg]) {
  console.error(`✗ unknown theme "${themeArg}". Known: ${Object.keys(PACKS).sort().join(", ")}`);
  process.exit(1);
}
/* The pack's canonical --mey-bg as a literal (status-bar / PWA colors). */
function packBgLiteral() {
  const css = readFileSync(join(root, "meymatrix/ui", PACKS[themeArg].css), "utf8");
  const at = css.indexOf(`[data-mey-theme="${themeArg}"] {`);
  if (at < 0) return null;
  const m = css.slice(at).match(/--mey-bg:\s*(#[0-9a-fA-F]{3,8})/);
  return m ? m[1] : null;
}
const PACK_BG = packBgLiteral();
const dirArg = args.includes("--dir") ? args[args.indexOf("--dir") + 1] : undefined;

if (!slugArg || !/^[a-z][a-z0-9-]*$/.test(slugArg)) {
  console.error("usage: node scripts/new-app.mjs <slug> [--theme <pack>] [--dir <name>] [--seat|--workbench|--appmap]");
  process.exit(1);
}

const slug = slugArg.replace(/^mey/, "");
if (!slug) {
  console.error("usage: node scripts/new-app.mjs <slug> [--theme <pack>] [--dir <name>] [--seat|--workbench|--appmap]  (slug must name something after the Mey prefix)");
  process.exit(1);
}
const pascal = slug.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const dir = dirArg ?? `mey${slug}`;
const display = `Mey${pascal}`;
const dest = join(root, dir);

if (existsSync(dest)) {
  console.error(`✗ ${dir}/ already exists — refusing to overwrite.`);
  process.exit(1);
}

/* Allocate the next free odd port from workspace-member package.json dev
 * scripts. Membership comes from pnpm-workspace.yaml globs (the single
 * source) — scanning the whole tree would catch appliance ports (vite
 * stage servers etc.) that live in a different range entirely. */
let maxPort = 3111;
{
  const members = [];
  for (const line of readFileSync(join(root, "pnpm-workspace.yaml"), "utf8").split("\n")) {
    const m = line.match(/^\s*-\s*["']?([^"']+)["']?\s*$/);
    if (!m) continue;
    const pat = m[1];
    if (pat.endsWith("/*")) {
      const base = join(root, pat.slice(0, -2));
      if (existsSync(base)) {
        for (const e of readdirSync(base, { withFileTypes: true })) {
          if (e.isDirectory() && e.name !== "node_modules") members.push(join(base, e.name));
        }
      }
    } else {
      members.push(join(root, pat));
    }
  }
  for (const dir of members) {
    const pkgPath = join(dir, "package.json");
    if (!existsSync(pkgPath)) continue;
    const m = readFileSync(pkgPath, "utf8").match(/--port\s+(\d+)/g) ?? [];
    for (const hit of m) maxPort = Math.max(maxPort, Number(hit.match(/\d+/)[0]));
  }
}
const port = maxPort % 2 === 0 ? maxPort + 1 : maxPort + 2;

/* Copy + token-replace text files. */
cpSync(join(root, "templates/app"), dest, { recursive: true });

/* Seed .env.local with the shared project's NEXT_PUBLIC_* values from
 * citadel/.env.local when present (round 12: hand-copied after scaffold).
 * Names only are logged — values never printed. */
{
  const srcEnv = join(root, ".env.local");
  if (existsSync(srcEnv)) {
    const keep = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_MEY_PUSH_VAPID_PUBLIC", "SUPABASE_SERVICE_ROLE_KEY"];
    const lines = readFileSync(srcEnv, "utf8").split("\n")
      .filter((l) => keep.some((k) => l.startsWith(`${k}=`)));
    if (lines.length) {
      writeFileSync(join(dest, ".env.local"), lines.join("\n") + "\n");
      console.log(`✓ .env.local seeded (${lines.map((l) => l.split("=")[0]).join(", ")})`);
    }
  }
}
const TEXT = /\.(ts|tsx|css|json|md|js|mjs)$/;
function replaceInFile(file) {
  let s = readFileSync(file, "utf8");
  s = s
    .replaceAll("MeyTemplate", display)
    .replaceAll("@meytemplate/app", `@mey${slug}/app`)
    .replaceAll("meytemplate", `mey${slug}`)
    .replaceAll("3113", String(port));
  if (file.endsWith("AppShell.tsx")) {
    const packIdentity = PACKS[themeArg].identity;
    const identity = packIdentity === "none" || packIdentity === "any" ? "sun" : packIdentity;
    s = s.replaceAll('element="sun"', `element="${identity}"`);
    if (themeArg !== "porcelain") s = s.replaceAll("porcelain", themeArg);
  }
  if (PACK_BG && (file.endsWith("layout.tsx") || file.endsWith("pwa.ts"))) {
    s = s.replaceAll("#faf8f6", PACK_BG);
  }
  if (file.endsWith("globals.css")) {
    if (themeArg !== "porcelain") s = s.replaceAll("porcelain", themeArg);
    const ups = "../".repeat(dir.split("/").length + 2);
    s = s.replace('@source "../../../meymatrix/ui/src"', `@source "${ups}meymatrix/ui/src"`);
  }
  if (file.endsWith("public/sw.js")) {
    // Stamp the service-worker VERSION to this app's 66-line (mey<slug>-66):
    // a fresh scaffold must not ship the template's mey-template-1 cache
    // names, or first paint after install can serve another app's shell.
    s = s.replace(/const VERSION = "[^"]*"/, `const VERSION = "mey${slug}-66"`);
  }
  if (file.endsWith("tsconfig.json")) {
    const depth = dir.split("/").length;
    s = s.replace('"extends": "../tsconfig.base.json"', `"extends": "${"../".repeat(depth)}tsconfig.base.json"`);
  }
  writeFileSync(file, s);
}
(function walk(d) {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (TEXT.test(e.name)) replaceInFile(p);
  }
})(dest);

/* Workbench variant: full-bleed editor frame instead of the marketing
 * shell (loop round 7: nav/footer/PWA banner all fight an editor frame —
 * the install banner would cover the status bar on every load). */
if (workbench) {
  const page = `"use client";

import {
  MeyActivityBar,
  MeyEditorShell,
  MeyIcon,
  MeyStatusBar,
  MeyStatusBarItem,
  MeyWorkbench,
} from "@meymatrix/ui";
import { useState } from "react";

/**
 * Workbench frame (scaffolded with --workbench): activity rail +
 * sidebar/editor/panel panes + status bar inside the editor shell.
 * Replace the placeholder panes with real views.
 */
export default function Page() {
  const [view, setView] = useState("explorer");
  return (
    <MeyEditorShell
      statusbar={
        <MeyStatusBar
          left={<MeyStatusBarItem icon={<MeyIcon name="branch" size={14} />}>main</MeyStatusBarItem>}
          right={<MeyStatusBarItem>Ln 1, Col 1</MeyStatusBarItem>}
        />
      }
    >
      <div className="flex h-full min-h-0">
        <MeyActivityBar
          value={view}
          onChange={setView}
          items={[
            { id: "explorer", label: "Explorer", icon: <MeyIcon name="files" size={24} /> },
            { id: "search", label: "Search", icon: <MeyIcon name="search" size={24} /> },
          ]}
        />
        <MeyWorkbench
          className="min-w-0 flex-1"
          left={{ title: "Explorer", children: <p className="px-3 py-2 text-sm opacity-70">Sidebar views mount here.</p> }}
          center={{ bare: true, scroll: false, children: <p className="px-3 py-2 text-sm opacity-70">Editor surface mounts here.</p> }}
          bottom={{ bare: true, scroll: false, children: <p className="px-3 py-2 text-sm opacity-70">Panel mounts here.</p> }}
        />
      </div>
    </MeyEditorShell>
  );
}
`;
  writeFileSync(join(dest, "src/app/page.tsx"), page);
  const shell = `"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";

/**
 * AppShell (workbench variant) — theme scope only, no nav/footer chrome
 * and no PWA install banner (it would cover the status bar). The
 * workbench frame owns the whole viewport.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell theme="${themeArg}" skipLink={false}>
      {children}
    </MeyShell>
  );
}
`;
  writeFileSync(join(dest, "src/components/AppShell.tsx"), shell);
  const globalsPath = join(dest, "src/app/globals.css");
  writeFileSync(
    globalsPath,
    readFileSync(globalsPath, "utf8") +
      "\n/* Workbench lock: the document never scrolls; panes do. */\nhtml,\nbody {\n  height: 100%;\n  overflow: hidden;\n}\n",
  );
}

/* AppMap variant: seven direction pages on the axial nav, wired from one
 * declarative map (defineAppMap). Generates the map module, route stubs,
 * and an AppShell whose nav slot is MeyAppMapNav. */
if (appmap) {
  const DIRECTIONS = [
    ["sun", "/", "Sun"],
    ["fire", "/fire", "Fire"],
    ["air", "/air", "Air"],
    ["water", "/water", "Water"],
    ["earth", "/earth", "Earth"],
    ["sky", "/sky", "Sky"],
    ["abyss", "/abyss", "Abyss"],
  ];
  const stubBody = (label, element) =>
    'import { MeyPageHeader } from "@meymatrix/ui";\n\n' +
    "export default function Page() {\n" +
    "  return (\n" +
    '    <main className="mx-auto max-w-5xl px-6 py-10">\n' +
    "      <MeyPageHeader\n" +
    '        kicker="__ELEMENT__"\n' +
    '        title="__LABEL__"\n' +
    "        description={<p>Replace this stub with the real page.</p>}\n" +
    "      />\n" +
    "    </main>\n" +
    "  );\n" +
    "}\n";
  for (const [element, path, label] of DIRECTIONS) {
    const body = stubBody().replaceAll("__ELEMENT__", element).replaceAll("__LABEL__", label);
    if (path === "/") {
      writeFileSync(join(dest, "src/app/page.tsx"), body);
    } else {
      const dirPath = join(dest, "src/app", path.slice(1));
      mkdirSync(dirPath, { recursive: true });
      writeFileSync(join(dirPath, "page.tsx"), body);
    }
  }
  const mapModule = [
    'import { defineAppMap } from "@meymatrix/ui/nav";',
    "",
    "/** The app map — one entry per direction eye on the axial nav.",
    " * Rename labels/paths to your pages; keep elements seated. */",
    "export const appMap = defineAppMap([",
    ...DIRECTIONS.map(([element, path, label]) => `  { element: "${element}", path: "${path}", label: "${label}" },`),
    "]);",
    "",
  ].join("\n");
  writeFileSync(join(dest, "src/lib/appmap.ts"), mapModule);
  const shell = [
    '"use client";',
    "",
    'import type { ReactNode } from "react";',
    'import Link from "next/link";',
    'import { usePathname } from "next/navigation";',
    'import { MeyAppMapNav, MeyShell, MeyWordmark } from "@meymatrix/ui";',
    'import { SITE } from "@/lib/site";',
    'import { appMap } from "@/lib/appmap";',
    'import MeyPwaMount from "./pwa/MeyPwaMount";',
    "",
    "/**",
    " * AppShell (appmap variant) — theme scope + axial nav wired from",
    " * src/lib/appmap.ts. The current page's eye enthrones at center.",
    " */",
    "export function AppShell({ children }: { children: ReactNode }) {",
    '  const pathname = usePathname() ?? "/";',
    "  return (",
    "    <MeyShell",
    '      theme="__THEME__"',
    "      pwa={<MeyPwaMount />}",
    "      nav={() => (",
    '        <div className="flex flex-col items-center gap-2 px-4 pt-3">',
    '          <MeyWordmark name={SITE.name.replace(/^Mey/, "")} />',
    "          <MeyAppMapNav map={appMap} pathname={pathname} LinkComponent={Link} />",
    "        </div>",
    "      )}",
    "      footer={() => (",
    '        <footer className="px-6 py-6 text-sm opacity-70">',
    "          <p>{SITE.name} — a Mey enterprise.</p>",
    "        </footer>",
    "      )}",
    "    >",
    "      {children}",
    "    </MeyShell>",
    "  );",
    "}",
    "",
  ].join("\n").replaceAll("__THEME__", themeArg);
  writeFileSync(join(dest, "src/components/AppShell.tsx"), shell);
}

/* Seat variant: login-gated seats modelled on MeyAvatar's wiring —
 * proxy guard (updateSession + PROTECTED_PREFIXES), auth callback +
 * Google starter + login/signup pages, demo seats + seed script, a
 * client-safe board-types stub, guarded prefixes mirrored into
 * src/lib/pwa.ts with a seat-first start URL, a /dashboard landing stub,
 * and a seat AppShell whose nav slot is AppSeatNav (full seven-eye row;
 * never hand-roll nav, never subset the row, never !important the dock).
 * The install logic lives in scripts/seat-install.mjs, shared with
 * scripts/add-seat.mjs (the same wiring on an existing app);
 * seat-install never overwrites an existing file. Default (non-seat)
 * output above is unchanged. */
if (seat) {
  // Fresh scaffold: force the seat AppShell over the template copy just
  // made (the pre-refactor behaviour). add-seat.mjs never forces.
  installSeat({ dest, root, display, themeArg, force: ["src/components/AppShell.tsx"] });
}

/* Emblem icons: extract the bound element's geometry + pack ground color
 * into src/lib/emblem-data.json, then generate favicon/PWA icons from it
 * (templates/app/scripts/gen-icons.mjs — SVG always, PNGs via Chromium
 * when available). Round 9 owner finding: shipped icons were generic
 * template art and no favicon was linked at all. */
{
  const identityRaw = PACKS[themeArg].identity;
  const identity = identityRaw === "none" || identityRaw === "any" ? "sun" : identityRaw;
  const read = (rel) => readFileSync(join(root, "meymatrix/ui", rel), "utf8");
  const grab = (text, re) => text.match(re)?.[1] ?? null;
  const emblemText = read(`src/emblems/${identity}.ts`);
  const eyeText = read("src/emblems/eye.ts");
  const elementsText = read("src/elements.ts");
  const pupilM = eyeText.match(/PUPIL\s*=\s*\{\s*cx:\s*([\d.-]+),\s*cy:\s*([\d.-]+),\s*r:\s*([\d.-]+)/);
  const emblemData = {
    shape: grab(emblemText, /SHAPE_D\s*=\s*"([^"]+)"/),
    tightViewBox: grab(emblemText, /TIGHT_VIEW_BOX\s*=\s*"([^"]+)"/),
    eye: grab(eyeText, /EYE_D\s*=\s*"([^"]+)"/),
    pupil: pupilM ? { cx: Number(pupilM[1]), cy: Number(pupilM[2]), r: Number(pupilM[3]) } : { cx: 0, cy: 0, r: 49 },
    accent: grab(elementsText, new RegExp(`id: "${identity}"[^}]*accent: "(#[0-9a-fA-F]{6})"`)) ?? "#ff4400",
    bg: PACK_BG ?? "#0a1428",
  };
  if (emblemData.shape && emblemData.eye && emblemData.tightViewBox) {
    writeFileSync(join(dest, "src/lib/emblem-data.json"), JSON.stringify(emblemData, null, 2) + "\n");
    try {
      execFileSync(process.execPath, ["scripts/gen-icons.mjs"], { cwd: dest, stdio: "inherit", timeout: 120000 });
    } catch (e) {
      console.warn(`! icon generation skipped (${e.message}) — run node scripts/gen-icons.mjs in ${dir} later.`);
    }
  } else {
    console.warn(`! emblem geometry not found for "${identity}" — favicon/PWA icons left as shipped.`);
  }
}

/* Workspace membership. */
const wsPath = join(root, "pnpm-workspace.yaml");
const ws = readFileSync(wsPath, "utf8");
if (!ws.includes(`"${dir}"`) && !ws.includes(`'${dir}'`)) {
  writeFileSync(wsPath, ws.replace(/\s*$/, "\n") + `  - "${dir}"\n`);
}

/* Deploy registry row. */
const tsvPath = join(here, "projects.tsv");
const tsv = readFileSync(tsvPath, "utf8");
if (!tsv.split("\n").some((l) => l.startsWith(`${slug}\t`))) {
  writeFileSync(tsvPath, tsv.replace(/\s*$/, "\n") + `${slug}\t${dir}\tTODO_vercel_project_id\t${slug}\n`);
}

/* Root dev script (text insert after dev:matrix so formatting is preserved). */
const rootPkgPath = join(root, "package.json");
const rootPkg = readFileSync(rootPkgPath, "utf8");
const scriptKey = `dev:${slug}`;
if (!rootPkg.includes(`"${scriptKey}"`)) {
  let withScript = rootPkg.replace(
    /("dev:matrix": "[^"]*",\n)/,
    `$1    "${scriptKey}": "pnpm --filter @mey${slug}/app dev",\n`,
  );
  const buildKey = `build:${slug}`;
  if (!rootPkg.includes(`"${buildKey}"`)) {
    withScript = withScript.replace(
      new RegExp(`("${scriptKey}": "[^"]*",\n)`),
      `$1    "${buildKey}": "pnpm --filter @mey${slug}/app build",\n`,
    );
  }
  if (withScript === rootPkg) {
    console.warn(`! could not insert ${scriptKey} into package.json — add it by hand.`);
  } else {
    writeFileSync(rootPkgPath, withScript);
  }
}

console.log(`✓ scaffolded ${display} at ${dir}/ (port ${port}, theme ${themeArg})`);
console.log(`  next: pnpm install && pnpm dev:${slug}`);
