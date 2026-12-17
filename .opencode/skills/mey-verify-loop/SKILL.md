---
name: mey-verify-loop
description: Use when verifying any Mey change — typecheck, tests, docs links, or device checks. Encodes Mey feedback-first scoped verification and what to never run.
---

# Mey Verify Loop

Typecheck is the agent's call, not a ritual.

- Skip for trivial copy, class names, CSS values, label text, prop swaps, static markup
- Run scoped for API/type changes, refactors, new components, routes
- **CSS/token-only diffs → visual probe only during iteration; defer
  typecheck to the commit boundary.** One scoped typecheck at the
  commit, not one per CSS edit — Round 17 burned 7 app typechecks
  re-verifying CSS-only changes that cannot move a type surface.
- **Never foreground `sleep`-poll background jobs.** Round 17 burned
  285s sleeping in a foreground shell waiting on background work.
  Launch background, keep working, and let the completion
  notification (or `notify_phone`) bring you back — no sleep loops,
  no repeated status polls.

## How

- Cheap first: `node scripts/check-routes.mjs` takes a second, run before `tsc`.
  In a multi-builder tree prefer the scoped form
  `node scripts/check-routes.mjs --app <citadel-relative-dir>` (repeatable) —
  it checks only that app's dead links AND only seed-UUID duplicates
  involving it, so another builder's stub doesn't fail your verification
  (unscoped remains the full-tree gate).
- `citadel/scripts/brand-guard.sh <paths you touched>` — cheap Mey-name check on changed files, run with the final verification batch. Full-repo audit mode lists pre-existing findings in other apps: report-only, never mass-rename — the naming law is additive.
- Anything past ~60s goes to background shell, never block conversation. Typecheck always in background.
- Verify only parts changed: `pnpm --filter <pkg> typecheck`, `pnpm --filter <pkg> test`
- Test runs are grep-first, but **save the full output to a file on the first run before grepping** — `pnpm --filter <pkg> test > /tmp/opencode/<pkg>-test.log 2>&1; grep -E "FAIL|Test Files|Tests " /tmp/opencode/<pkg>-test.log`. Never `tail` alone (round 13: `tail` hid a vitest FAIL line and a red suite shipped as green); `tail` only after the grep summary is clean. Keep the saved file: on failure, read the tail/detail from it instead of re-running the whole suite just to see the error (round 15: a second full run was burned because the first run's output had been piped away).
- Run once at end after all edits, batched. Never after each step.
- **Typecheck gate at the first-build milestone — before any screenshot
  loop, not at the end.** The moment a new app/component/theme first
  builds (routes render, type surfaces exist), run the scoped
  typecheck then. A red type surface discovered after screenshot
  rounds means every capture was of a broken build; a green gate at
  first-build makes the visual loop trustworthy from round 1.
- **Session-start kickoff rule:** when the brief says publish/deploy,
  load `mey-deploy-release` in the *initial* skill batch alongside
  the other session skills — not mid-task when the deploy is already
  due. Deploy constraints (clean tree, one project at a time, bundle
  rules) shape commits from the first edit, so they belong in the
  kickoff set, not the handoff checklist.
- Deploy-bound work skips local typecheck — Vercel build type-checks, deploy is the gate. Confirm build clean after.
- Screenshots via the browse tool are REQUIRED while designing anything new (element, theme, page, component) — permanent AGENTS.md rule, both modes where theming applies, desktop + 390px, taken *during* the build, not after. A design never screenshot during its creation is not done, however green the typecheck is.
- Capture discipline (reconciled Round 18): path-less inline returns ONLY for single hero shots (≤3 per execute). Batch loops save to explicit paths and return paths only (they feed contact sheets) — never `cp` screenshots around afterwards.
- **Screenshot paths: relative + private-owned, always.** Saved captures
  go under a relative private working dir you own (e.g. `tmp/...` in the
  session workspace) — never absolute paths (`/tmp/...`, `/mey/...`) in
  tool calls or reports, never committed, never copied into app
  `public/` dirs. Prefer **inline returns for heroes** (≤3 shots, eyeball
  immediately) and **contact sheets for batches** (one sheet read beats
  twenty inline returns blowing the context).
- **Numeric 390px overflow eval, per seat, alongside screenshots:** at a
  390px viewport, evaluate both numbers and require equality —
  `document.documentElement.scrollWidth === document.documentElement.clientWidth`
  — reporting the pair (e.g. `427 vs 390`) for every seat/route checked.
  A mismatch is a defect to trace to the offender element (ancestor
  chain + hide-to-isolate), never to mask with new `overflow-x-hidden`.
- `node scripts/check-sw-bump.mjs [app]` (citadel root): reports when an app's CSS/theme commits are newer than its `public/sw.js` VERSION bump — installed PWAs would keep serving cached paint. Run it in the final batch for any app whose visuals changed. Args accept **projects.tsv keys** (`foundry` → `meyfoundry/web`) as well as dirs; an unknown key/dir or a dir with no `public/sw.js` now **exits 2** (was a silent NOTE + exit 0 that hid a wasted cycle) — WARN/OK for valid apps stays warning-only exit 0. **Deploy gate:** `scripts/deploy.sh` preflight runs it for the target app — report mode first (loud WARN), FAILING only under `--strict`: app has a sw.js older than its latest CSS/theme commit AND was already deployed once (real Vercel id in projects.tsv; a TODO bootstrap has no installed clients to strand). Override a deliberate exception with `SW_BUMP_STRICT=0 scripts/deploy.sh …` — and say so in the deploy report. Bump VERSION in the same commit as the visual change and the gate never fires.
- `node scripts/check-rsc-props.mjs [--app <dir> …]` (citadel root, grep heuristic): flags function-typed props passed from server files to client components (inline arrows, same-file handlers, `.bind`) — they cannot cross the RSC boundary and fail in the browser, not the build. Server Actions (imported from a `"use server"` module) are exempt. Run scoped (`--app`) in the final batch alongside check-routes whenever you touch a page/layout or a client component's props. Documented limits in the script header (no cross-file dataflow, no spread/object-smuggled functions) — a clean run is evidence, not proof.
- **Shared-localhost cookie-jar discriminating recipe** (session-drop /
  "signed in but bounced" proofs across parallel seat apps): all apps on
  `localhost` share one cookie host and the same `sb-<project-ref>-auth-token`
  name (ports don't partition), so a session minted on app A is visible on
  app B and B's rotation/sign-out can drop A's proof. To discriminate:
  (1) in a FRESH isolated browser profile, sign in on app A via
  `localhost:<A-port>` and confirm B (`localhost:<B-port>`, same profile)
  also looks signed in — shared jar, NOT a B login; (2) interleave
  `127.0.0.1:<B-port>` — a different host with its own jar — B must demand
  a fresh sign-in there; if it doesn't, the session came from somewhere
  else entirely; (3) repeat the proof under fleet hostnames
  (`dev.<app>.meyempire.com`, one host per app) — the reliable parallel
  setup. A failure that only appears when interleaving localhost apps is
  a cookie-jar collision until proven otherwise; `<slug>.localhost`
  loopbacks are not wired (see `scripts/dev.mjs` header).

## Never

- Never full-workspace `pnpm -r typecheck`, `test`, `build`
- Never `pnpm build` as verification
- Never Playwright as a test runner (no Playwright test suites / browser-test automation) — this ban does NOT cover visual verification: screenshots via the browse tool are required during design (see above)
- Never `pkill` — it freezes the machine
- Never foreground `sleep`-poll a background job (285s burned in Round 17) — background + notify, keep working
- Never touch user's dev servers — do not start, stop, restart, kill, or kill sibling PIDs. Use scoped checks; ask user to check live page. (Servers are tracked via `node scripts/dev.mjs status` — multiple may run at once on Node 24; status is read-only and safe.)

`pnpm docs:check` is cheap and static — run when you added or renamed routes/links.
