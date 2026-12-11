---
name: mey-verify-loop
description: Use when verifying any Mey change — typecheck, tests, docs links, or device checks. Encodes Mey feedback-first scoped verification and what to never run.
---

# Mey Verify Loop

Typecheck is the agent's call, not a ritual.

- Skip for trivial copy, class names, CSS values, label text, prop swaps, static markup
- Run scoped for API/type changes, refactors, new components, routes

## How

- Cheap first: `node scripts/check-routes.mjs` takes a second, run before `tsc`
- `citadel/scripts/brand-guard.sh <paths you touched>` — cheap Mey-name check on changed files, run with the final verification batch. Full-repo audit mode lists pre-existing findings in other apps: report-only, never mass-rename — the naming law is additive.
- Anything past ~60s goes to background shell, never block conversation. Typecheck always in background.
- Verify only parts changed: `pnpm --filter <pkg> typecheck`, `pnpm --filter <pkg> test`
- Test runs are grep-first: first run is `pnpm --filter <pkg> test 2>&1 | grep -E "FAIL|Test Files|Tests "` — never `tail` alone (round 13: `tail` hid a vitest FAIL line and a red suite shipped as green). `tail` only after the grep summary is clean.
- Run once at end after all edits, batched. Never after each step.
- Deploy-bound work skips local typecheck — Vercel build type-checks, deploy is the gate. Confirm build clean after.

## Never

- Never full-workspace `pnpm -r typecheck`, `test`, `build`
- Never `pnpm build` as verification
- Never Playwright — no screenshots, visual checks, browser tests
- Never `pkill` — it freezes the machine
- Never touch user's dev servers — do not start, stop, restart, kill, or kill sibling PIDs. Use scoped checks; ask user to check live page.

`pnpm docs:check` is cheap and static — run when you added or renamed routes/links.
