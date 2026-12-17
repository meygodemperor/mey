/**
 * Seat installer — shared by `scripts/new-app.mjs --seat` (fresh scaffold)
 * and `scripts/add-seat.mjs` (existing app). File contents are the
 * MeyAvatar-modelled seat wiring from new-app.mjs, verbatim; this module
 * only changes *where* they land and makes the install idempotent:
 * an existing file is skipped with a note, so add-seat is safe to
 * re-run on a live app (new-app --seat forces only the seat AppShell
 * over the template copy it just made).
 *
 * Guarded prefixes: src/lib/pwa.ts is patched in place only when its
 * MEY_GUARDED_PREFIXES is still the empty template list; once guarded,
 * a re-run leaves it alone.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** All seat files as [relativePath, content] pairs (contents end with \n). */
export function seatFiles({ display, themeArg = "porcelain", seatPrefixes = ["/dashboard"] }) {
  const SEAT_PREFIXES = seatPrefixes;
  const files = [];
  const writeSeatFile = (rel, content) => {
    files.push([rel, content.endsWith("\n") ? content : content + "\n"]);
  };

  writeSeatFile("src/proxy.ts", `import { type NextRequest } from "next/server";
import { redirectWithSessionCookies, updateSession } from "@meymatrix/supabase/server";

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
    // Session-drop fix: carry updateSession's refreshed cookies onto the
    // redirect — a bare redirect response here would discard them.
    return redirectWithSessionCookies(url, response);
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
import { useSearchParams } from "next/navigation";
import { signInWithPassword, signUpWithPassword } from "@meymatrix/auth/client";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";
import { safeNextPath } from "@/lib/auth";

/**
 * The shared account form — login or signup against the one Supabase
 * project. Signup confirms by email: with confirmation on, the user gets a
 * check-your-inbox notice and returns through \`/auth/callback\`.
 */
export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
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
        // Sign-in race fix: the browser client writes the session cookies
        // asynchronously — a soft client navigation + refresh can race those writes and
        // land on the seat before the proxy sees a session (bounce back to
        // /login, looking like a dropped sign-in). A hard navigation waits
        // for the cookie jar, so the seat proxy sees the session first try.
        // Demo one-tap sign-ins in apps with seeded seats keep their own
        // flow — this template form has no demo buttons by design.
        window.location.assign(next);
      } else {
        const redirectTo = window.location.origin + "/auth/callback?next=" + encodeURIComponent(next);
        const { data, error: signUpError } = await signUpWithPassword(email, password, redirectTo);
        if (signUpError) throw signUpError;
        if (data.session) {
          window.location.assign(next);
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

  writeSeatFile("src/components/AppShell.tsx", `"use client";

import type { ReactNode } from "react";
import { MeyHashScroll, MeyShell } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { AppSeatNav } from "./AppSeatNav";
import MeyPwaMount from "./pwa/MeyPwaMount";

/**
 * AppShell (seat variant) — theme scope + the axial seat nav. The nav
 * slot is AppSeatNav: a MeyAxialNav (origin="sun") with the FULL
 * seven-eye row. Fill its hrefs/labels maps with this app's direction
 * pages; never hand-roll a nav bar, never subset the row, and never
 * override dock positioning with !important CSS. Eyes only: the nav
 * row carries no sign-out/account or mode controls — those live in
 * page/footer/settings surfaces (AppSeatNav is copied verbatim from
 * templates/app, so scaffold output is eyes-only by construction).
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
      <MeyHashScroll />
      {children}
    </MeyShell>
  );
}
`);
  return files;
}

function demoSlug(display) {
  return display.replace(/^Mey/, "").toLowerCase();
}

/** Extra seat files new-app --seat did not previously install: demo
 * seats (adapted from the MeyVanguard/MeyHeroix/MeyLearn scaffold —
 * placeholder people until the app seeds real profiles), the seed
 * script that creates their auth users, and the client-safe
 * board-types stub (the mey-new-app convention). */
export function seatExtraFiles({ display }) {
  const slug = demoSlug(display);
  const domain = display.toLowerCase();
  const password = `${slug}-hero-66`;
  return [
    ["src/lib/demo-seats.ts", `/**
 * Demo seats — two seeded accounts people can sign in as and act with.
 * Backed by real Supabase Auth users created by scripts/seed-auth.mjs.
 * Shared demo password by design, shown on the login page like
 * MeyVanguard/MeyHeroix/MeyLearn. Replace the placeholder people below
 * with this app's seeded profiles — keep slug/email in sync with
 * scripts/seed-auth.mjs (same ids, same emails).
 */
export const DEMO_PASSWORD = "${password}";

export interface DemoSeat {
  slug: string;
  label: string;
  email: string;
  blurb: string;
}

export const DEMO_SEATS: DemoSeat[] = [
  {
    slug: "first-hero",
    label: "First Hero",
    email: "first@${domain}.demo",
    blurb: "Placeholder demo seat — replace with the first seeded hero profile.",
  },
  {
    slug: "second-hero",
    label: "Second Hero",
    email: "second@${domain}.demo",
    blurb: "Placeholder demo seat — replace with the second seeded hero profile.",
  },
];
`],
    ["scripts/seed-auth.mjs", `#!/usr/bin/env node
/**
 * Seed the demo auth users demo-seats.ts lists, with fixed UUIDs the
 * app's demo profiles link to. Reads SUPABASE_SERVICE_ROLE_KEY + the
 * publishable key from this app's .env.local; values never printed.
 * Idempotent: existing users are found by email and left as-is.
 *
 * Before seeding: replace the placeholder UUIDs below with the ids the
 * demo profiles carry, and — if the app links profiles to users (e.g.
 * a heroes table with user_id) — add the link update per user here,
 * modelled on meyvanguard/scripts/seed-auth.mjs.
 */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => l.split(/=(.*)/s).slice(0, 2)),
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const service = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !service) { console.error("missing Supabase env in .env.local"); process.exit(1); }

const admin = createClient(url, service, { auth: { persistSession: false } });

const USERS = [
  { id: "66666666-6666-4666-8666-666666666666", email: "first@${domain}.demo", password: "${password}" },
  { id: "77777777-7777-4777-8777-777777777777", email: "second@${domain}.demo", password: "${password}" },
];

for (const u of USERS) {
  const { data: created, error } = await admin.auth.admin.createUser({
    id: u.id, email: u.email, password: u.password, email_confirm: true,
  });
  if (!error) {
    console.log(\`created \${u.email} id-matches=\${created.user.id === u.id}\`);
    continue;
  }
  const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const found = list?.users?.find((x) => x.email === u.email);
  if (found) console.log(\`exists \${u.email} id-matches=\${found.id === u.id}\`);
  else { console.error(\`failed \${u.email}: \${error.message}\`); process.exit(1); }
}
`],
    ["src/lib/board-types.ts", `/**
 * Board view types — client-safe shapes shared by this app's server
 * data fetchers and its client components. No server imports live
 * here: importing a server-data module from a client component drags
 * next/headers into the browser bundle (the mey-new-app convention).
 * Replace the placeholder line type with the app's real board shapes.
 */
export interface SeatBoardLine {
  id: string;
  label: string;
}
`],
  ];
}

/** Copy templates/app's AppSeatNav when the app does not have one yet. */
function templateAppSeatNav(root) {
  const p = join(root, "templates/app/src/components/AppSeatNav.tsx");
  return existsSync(p) ? readFileSync(p, "utf8") : null;
}

/**
 * Install (or top up) seat wiring in an app directory. Never overwrites
 * an existing file — each present file is reported as skipped.
 * Returns { installed, skipped } relative paths.
 */
export function installSeat({ dest, root, display, themeArg = "porcelain", seatPrefixes = ["/dashboard"], force = [], log = (m) => console.log(m) }) {
  const installed = [];
  const skipped = [];
  const writeIfAbsent = (rel, content) => {
    const p = join(dest, rel);
    // `force` is the fresh-scaffold path only (new-app --seat replacing
    // the template AppShell it just copied); add-seat never forces.
    if (existsSync(p) && !force.includes(rel)) {
      skipped.push(rel);
      log(`… seat: ${rel} already present — skipped (never overwritten)`);
      return;
    }
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content.endsWith("\n") ? content : content + "\n");
    installed.push(rel);
    log(`✓ seat: ${rel}`);
  };

  for (const [rel, content] of seatFiles({ display, themeArg, seatPrefixes })) {
    writeIfAbsent(rel, content);
  }
  for (const [rel, content] of seatExtraFiles({ display })) {
    writeIfAbsent(rel, content);
  }
  if (root) {
    const nav = templateAppSeatNav(root);
    if (nav !== null) writeIfAbsent("src/components/AppSeatNav.tsx", nav);
  }

  /* Guarded prefixes + seat-first start URL in the PWA identity. */
  {
    const pwaPath = join(dest, "src/lib/pwa.ts");
    if (!existsSync(pwaPath)) {
      skipped.push("src/lib/pwa.ts (guarded prefixes)");
      log("… seat: src/lib/pwa.ts not found — skipped guarded-prefix patch (add MEY_GUARDED_PREFIXES by hand)");
    } else {
      const before = readFileSync(pwaPath, "utf8");
      const guardedMatch = before.match(/MEY_GUARDED_PREFIXES[^=]*=\s*\[([^\]]*)\]/);
      const already = guardedMatch && guardedMatch[1].trim() !== "";
      if (already) {
        skipped.push("src/lib/pwa.ts (guarded prefixes)");
        log("… seat: src/lib/pwa.ts already guarded — skipped (never overwritten)");
      } else {
        let pwa = before
          .replace('startUrl: "/"', `startUrl: "${seatPrefixes[0]}"`)
          .replace(
            /\/\*\* Routes behind login\.[\s\S]*?delete this \(and the\n\s*\* guarded copy in src\/proxy\.ts\) or keep it in sync when adding auth\. \*\//,
            `/** Seat routes behind login online — and behind a local session offline.\n * Keep in sync with PROTECTED_PREFIXES in src/proxy.ts — both lists guard\n * the same seats. */`,
          );
        if (guardedMatch) {
          pwa = pwa.replace(/export const MEY_GUARDED_PREFIXES[^;]*;/, `export const MEY_GUARDED_PREFIXES = ${JSON.stringify(seatPrefixes)};`);
        }
        if (pwa !== before) {
          writeFileSync(pwaPath, pwa);
          installed.push("src/lib/pwa.ts (guarded prefixes + startUrl)");
          log("✓ seat: src/lib/pwa.ts guarded prefixes + startUrl");
        } else {
          skipped.push("src/lib/pwa.ts (guarded prefixes)");
          log("… seat: src/lib/pwa.ts guarded-prefix pattern not found — skipped (add MEY_GUARDED_PREFIXES by hand)");
        }
      }
    }
  }

  log(`✓ seat wiring installed (guarded: ${seatPrefixes.join(", ")}) — fill AppSeatNav hrefs/labels + expand both guarded lists together. Nav row = eyes only (account/mode controls go in page/footer surfaces).`);
  return { installed, skipped };
}
