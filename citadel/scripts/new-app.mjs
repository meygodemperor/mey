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
    const keep = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_MEY_PUSH_VAPID_PUBLIC"];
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
 * Google starter + login/signup pages, guarded prefixes mirrored into
 * src/lib/pwa.ts with a seat-first start URL, a /dashboard landing stub,
 * and a seat AppShell whose nav slot is AppSeatNav (full seven-eye row;
 * never hand-roll nav, never subset the row, never !important the dock).
 * Default (non-seat) output above is unchanged. */
if (seat) {
  const SEAT_PREFIXES = ["/dashboard"];
  const writeSeatFile = (rel, content) => {
    const p = join(dest, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content.endsWith("\n") ? content : content + "\n");
    console.log(`✓ seat: ${rel}`);
  };

  writeSeatFile("src/proxy.ts", `import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@meymatrix/supabase/server";

/**
 * Seat pages need a Mey account; the landing stays public. Session
 * cookies refresh on every route — the guard below only redirects.
 * Keep PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in
 * src/lib/pwa.ts — both lists guard the same seats.
 */
const PROTECTED_PREFIXES = ${JSON.stringify(SEAT_PREFIXES)};

export default async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;
  const guarded = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (guarded && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Keep the full incoming path (query included) so a re-login returns
    // to the exact seat, not just its pathname.
    url.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  // _next/webpack-hmr carries the dev websocket — it must never hit the auth
  // proxy or the HMR connection wedges.
  matcher: ["/((?!_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)"],
};
`);

  writeSeatFile("src/lib/auth.ts", `/**
 * Re-export of the kit helper with this app's seat default (${SEAT_PREFIXES[0]}).
 * New code may import \`safeNextPath\` from \`@meymatrix/auth/client\`
 * directly and pass the fallback explicitly.
 */
import { safeNextPath as kitSafeNextPath } from "@meymatrix/auth/client";

export function safeNextPath(value: string | null, fallback = "${SEAT_PREFIXES[0]}"): string {
  return kitSafeNextPath(value, fallback);
}
`);

  writeSeatFile("src/app/auth/callback/route.ts", `import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { safeNextPath } from "@/lib/auth";

/**
 * Email-confirmation and OAuth landing: Supabase redirects here with a
 * \`code\` (or provider \`error\` params), we exchange the code for a session
 * and send the user on to their \`next\` page. Failures redirect to login
 * with a distinct \`error\` code (\`provider\` | \`exchange\` | \`confirm\`) plus a
 * server-side log line, so the cause is diagnosable from the terminal.
 */
export async function GET(request: NextRequest) {
  // Next dev builds request.url from the listen address (0.0.0.0), not the
  // Host the phone sent — so the origin comes from the headers instead,
  // which keeps the landing address right on prod, localhost, and LAN.
  const url = new URL(request.url);
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const proto =
    request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "") ?? "http";
  const origin = proto + "://" + host;
  const next = safeNextPath(url.searchParams.get("next"));

  const providerError = url.searchParams.get("error");
  if (providerError) {
    console.error(
      "[auth/callback] provider refused: " + providerError + " — " + (url.searchParams.get("error_description") ?? "no description"),
    );
    return NextResponse.redirect(
      origin + "/login?error=provider&next=" + encodeURIComponent(next),
    );
  }

  const code = url.searchParams.get("code");
  if (code) {
    const client = await createServerSupabaseClient();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(origin + next);
    console.error("[auth/callback] code exchange failed: " + error.message);
    return NextResponse.redirect(
      origin + "/login?error=exchange&next=" + encodeURIComponent(next),
    );
  }

  console.error("[auth/callback] hit with no code and no provider error");
  return NextResponse.redirect(origin + "/login?error=confirm");
}
`);

  writeSeatFile("src/app/auth/google/route.ts", `import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/auth";

/**
 * Google sign-in starter. Builds the Supabase authorize URL on the server
 * (PKCE verifier + S256 challenge via Node crypto) and stores the verifier
 * in the exact cookie the \`/auth/callback\` exchange reads back — so the
 * phone needs no scripts, no WebCrypto, and no hydration for this tap.
 * Works from any origin (prod domain, localhost, LAN IP) because the
 * return address is derived from the incoming request. Requires Google
 * OAuth enabled on the shared Supabase project.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const proto =
    request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "") ?? "http";
  const origin = proto + "://" + host;
  const next = safeNextPath(url.searchParams.get("next"));

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    return NextResponse.redirect(origin + "/login?error=provider&next=" + encodeURIComponent(next));
  }
  const ref = new URL(supabaseUrl).hostname.split(".")[0];

  // High-entropy verifier (unreserved chars only, per RFC 7636) + S256 challenge.
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  // Same cookie the Supabase server client reads in /auth/callback:
  // \`sb-<ref>-auth-token-code-verifier\`, JSON-wrapped exactly as the
  // SDK writes it (its reader JSON-parses and drops anything else).
  // Short-lived, host-only (no Domain so it stays on this origin),
  // Lax so the top-level return trip carries it. No Secure flag — the
  // dev server runs over plain http on the LAN.
  const callback = new URL("/auth/callback", origin);
  callback.searchParams.set("next", next);
  const authorize = new URL(supabaseUrl + "/auth/v1/authorize");
  authorize.searchParams.set("provider", "google");
  authorize.searchParams.set("redirect_to", callback.toString());
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "s256");

  const response = NextResponse.redirect(authorize.toString());
  response.cookies.set("sb-" + ref + "-auth-token-code-verifier", JSON.stringify(verifier), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 300,
  });
  return response;
}
`);

  writeSeatFile("src/components/auth/AuthForm.tsx", `"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signInWithPassword, signUpWithPassword } from "@meymatrix/auth/client";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import { safeNextPath } from "@/lib/auth";

/**
 * The shared account form — login or signup against the one Supabase
 * project. Signup confirms by email: with confirmation on, the user gets a
 * check-your-inbox notice and returns through \`/auth/callback\`.
 */
export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const search = useSearchParams();
  const next = safeNextPath(search.get("next"));
  const urlError = search.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkInbox, setCheckInbox] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "login") {
        const { error: signInError } = await signInWithPassword(email, password);
        if (signInError) throw signInError;
        router.push(next);
        router.refresh();
      } else {
        const redirectTo = window.location.origin + "/auth/callback?next=" + encodeURIComponent(next);
        const { data, error: signUpError } = await signUpWithPassword(email, password, redirectTo);
        if (signUpError) throw signUpError;
        if (data.session) {
          router.push(next);
          router.refresh();
        } else {
          setCheckInbox(true);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (checkInbox) {
    return (
      <div className="rounded border p-6" style={{ background: "var(--mey-surface, #ffffff)", color: "var(--mey-text, #1a0b0b)", borderColor: "var(--mey-line-strong, currentColor)" }}>
        <p className="text-lg font-semibold">Check your inbox.</p>
        <p className="mt-2 text-sm opacity-80">
          We sent a confirmation link to <strong>{email}</strong>. Follow it to finish creating your
          account — then you are in.
        </p>
      </div>
    );
  }

  const other =
    mode === "login"
      ? { href: "/signup?next=" + encodeURIComponent(next), label: "New here? Create an account." }
      : { href: "/login?next=" + encodeURIComponent(next), label: "Have an account? Log in." };

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {/* Plain server-started link: navigates even with no scripts running. */}
      <MeyButton variant="outline" className="w-full" href={"/auth/google?next=" + encodeURIComponent(next)}>
        Continue with Google
      </MeyButton>
      <div className="flex items-center gap-3 text-xs tracking-wide uppercase opacity-60">
        <span aria-hidden className="h-px flex-1 bg-current opacity-30" />
        or continue with email
        <span aria-hidden className="h-px flex-1 bg-current opacity-30" />
      </div>
      <div className="grid gap-1.5">
        <MeyLabel htmlFor="mey-email">Email</MeyLabel>
        <MeyInput
          id="mey-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={busy}
          placeholder="you@example.com"
        />
      </div>
      <div className="grid gap-1.5">
        <MeyLabel htmlFor="mey-password">Password</MeyLabel>
        <MeyInput
          id="mey-password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={busy}
          placeholder="••••••••"
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium">
          {error}
        </p>
      ) : urlError ? (
        <p role="alert" className="text-sm font-medium">
          {urlError === "provider"
            ? "The sign-in provider refused the request. Check the provider setup, then try again."
            : urlError === "exchange"
              ? "The provider sent you back but the session could not be completed. Try again — if it persists, the app log has the cause."
              : "That sign-in link is missing or expired. Try again."}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-center gap-4">
        <MeyButton type="submit" size="lg" disabled={busy}>
          {busy ? "One moment…" : mode === "login" ? "Log in" : "Create account"}
        </MeyButton>
        <Link href={other.href} className="text-sm underline underline-offset-4">
          {other.label}
        </Link>
      </div>
    </form>
  );
}
`);

  const loginPage = (mode) => {
    const isLogin = mode === "login";
    return `import type { Metadata } from "next";
import { Suspense } from "react";
import { MeyPageChrome } from "@meymatrix/ui";
import AuthForm from "@/components/auth/AuthForm";

export const metadata: Metadata = {
  title: "${isLogin ? "Log in" : "Create account"}",
  description: "${isLogin ? `Log in to your ${display} account to enter the seats.` : `Create your ${display} account — one account across every Mey app.`}",
  alternates: { canonical: "${isLogin ? "/login" : "/signup"}" },
  robots: { index: false, follow: true },
};

export default function ${isLogin ? "LoginPage" : "SignupPage"}() {
  return (
    <>
      <MeyPageChrome fullBleed hideNav />
      <section className="grid min-h-dvh place-items-center px-4 py-12">
        <div
          className="w-full max-w-md rounded border p-8 shadow-sm"
          style={{ background: "var(--mey-surface, #ffffff)", color: "var(--mey-text, #1a0b0b)", borderColor: "var(--mey-line-strong, currentColor)" }}
        >
          <p className="text-xs font-semibold tracking-widest uppercase opacity-60">Mey account</p>
          <h1 className="mt-2 text-3xl font-bold">${isLogin ? "Log <em>in.</em>" : "Become <em>one of us.</em>"}</h1>
          <p className="mt-3 text-sm opacity-80">
            ${isLogin ? "The seats beyond the landing are for account holders. Log in — you return to where you were headed." : "One account across every Mey app. Create it here — it takes an email and a password."}
          </p>
          <div className="mt-8">
            <Suspense>
              <AuthForm mode="${mode}" />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
`;
  };
  writeSeatFile("src/app/login/page.tsx", loginPage("login"));
  writeSeatFile("src/app/signup/page.tsx", loginPage("signup"));

  writeSeatFile("src/app/dashboard/page.tsx", `import { MeyCard } from "@meymatrix/ui";

/**
 * The first seat page (behind the proxy guard) and the PWA start URL.
 * Replace this stub with the app's real landing seat.
 */
export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-16">
      <MeyCard>
        <h1 className="text-3xl font-bold">You are in.</h1>
        <p className="mt-2">
          This seat is behind login (src/proxy.ts + MEY_GUARDED_PREFIXES in
          src/lib/pwa.ts — keep both lists in sync). Replace this stub with
          the real first seat page.
        </p>
      </MeyCard>
    </div>
  );
}
`);

  /* Guarded prefixes + seat-first start URL in the PWA identity. */
  {
    const pwaPath = join(dest, "src/lib/pwa.ts");
    let pwa = readFileSync(pwaPath, "utf8");
    pwa = pwa
      .replace('startUrl: "/"', `startUrl: "${SEAT_PREFIXES[0]}"`)
      .replace(
        /\/\*\* Routes behind login\.[\s\S]*?delete this \(and the\n\s*\* guarded copy in src\/proxy\.ts\) or keep it in sync when adding auth\. \*\//,
        `/** Seat routes behind login online — and behind a local session offline.\n * Keep in sync with PROTECTED_PREFIXES in src/proxy.ts — both lists guard\n * the same seats. */`,
      )
      .replace("export const MEY_GUARDED_PREFIXES: string[] = [];", `export const MEY_GUARDED_PREFIXES = ${JSON.stringify(SEAT_PREFIXES)};`);
    writeFileSync(pwaPath, pwa);
    console.log("✓ seat: src/lib/pwa.ts guarded prefixes + startUrl");
  }

  /* Seat AppShell: nav slot is AppSeatNav (full seven-eye row). Fill its
   * hrefs/labels maps in src/components/AppSeatNav.tsx defaults or via
   * props here — never hand-roll a nav bar, never subset the row. */
  writeSeatFile("src/components/AppShell.tsx", `"use client";

import type { ReactNode } from "react";
import { MeyShell } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { AppSeatNav } from "./AppSeatNav";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — theme scope + the axial seat nav. The nav
 * slot is AppSeatNav: a MeyAxialNav (origin="sun") with the FULL
 * seven-eye row. Fill its hrefs/labels maps with this app's direction
 * pages; never hand-roll a nav bar, never subset the row, and never
 * override dock positioning with !important CSS.
 *
 * Guarded seat routes live behind login via src/proxy.ts; keep its
 * PROTECTED_PREFIXES in sync with MEY_GUARDED_PREFIXES in src/lib/pwa.ts.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <MeyShell
      theme="${themeArg}"
      pwa={<MeyPwaMount />}
      nav={() => <AppSeatNav />}
      footer={() => (
        <footer className="px-6 py-6 text-sm opacity-70">
          <p>{SITE.name} — a Mey enterprise.</p>
        </footer>
      )}
    >
      {children}
    </MeyShell>
  );
}
`);
  console.log(`✓ seat wiring installed (guarded: ${SEAT_PREFIXES.join(", ")}) — fill AppSeatNav hrefs/labels + expand both guarded lists together.`);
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
  writeFileSync(tsvPath, tsv.replace(/\s*$/, "\n") + `${slug}\t${dir}\tTODO_vercel_project_id\n`);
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
