---
name: mey-new-app
description: Scaffold a new Mey app from templates/app with scripts/new-app.mjs. Use when asked to create a new website/app on @meymatrix.
metadata:
  opencode/autoinvoke: false
---

# New Mey app

1. Run the generator (ask first — it writes files and edits workspace wiring):

   ```sh
   node scripts/new-app.mjs <slug> [--theme <pack>] [--workbench|--seat|--appmap]
   ```

   `--workbench` scaffolds a full-bleed editor frame (EditorShell +
   Workbench + activity/status bars, no nav/footer/PWA banner) instead
   of the marketing shell — use it for tool/editor-shaped apps.
   `--seat` installs MeyAvatar-modelled seat wiring after the normal
   copy: `src/proxy.ts` guard, `/login` + `/signup`, `/auth/callback` +
   `/auth/google`, guarded prefixes mirrored into `src/lib/pwa.ts`
   (seat-first start URL), a `/dashboard` stub, and a seat AppShell
   mounting `AppSeatNav`. Default (non-seat) output is unchanged. For
   an app scaffolded without it, `node scripts/add-seat.mjs <app-dir>`
   installs the same wiring idempotently (never overwrites).

   `<slug>` is the bare name (`hero` → `meyhero/`, `@meyhero/app`).
   It allocates the next free odd port, copies `templates/app`, replaces
   name/port/theme tokens, adds the `pnpm-workspace.yaml` member, a
   `projects.tsv` row, and a root `dev:<slug>` script.

2. `pnpm install`, then check ports before starting anything
   (`node scripts/dev.mjs status` — tracked concurrent servers are
   allowed on Node 24 + Next 16.3; stop showcase/helper servers you
   started if the machine is loaded), then start under Node 24.18.0
   via `node scripts/dev.mjs start <slug>` (refuses duplicates),
   curl-wait for 200, and screenshot the page before building on it.

3. Choose the variant (see `templates/app/README.md`):
   - **static**: default as generated. No auth.
   - **seat**: `--seat` (above) — proxy + auth routes + guarded prefixes
     land modelled on MeyAvatar (`updateSession`, `PROTECTED_PREFIXES`
     kept in sync with `MEY_GUARDED_PREFIXES` in `src/lib/pwa.ts`).
     The generated proxy redirects via `redirectWithSessionCookies(url,
     response)` — never a bare `NextResponse.redirect`, which discards
     the cookies `updateSession` just refreshed (session-drop fix). The
     generated `AuthForm` hard-navigates (`window.location.assign(next)`)
     after sign-in instead of `router.push` + refresh racing the cookie
     writes. **Shared-localhost cookie jar:** all seat apps on localhost
     share one cookie host (same `sb-<project-ref>-auth-token` name,
     ports don't partition) — parallel localhost proof sessions bleed
     sessions into each other and a sibling's sign-out/rotation can drop
     yours. Prefer fleet hostnames (`dev.<app>.meyempire.com`) for
     parallel proof, or isolated browser profiles; `<slug>.localhost`
     loopbacks are not wired (no hostname plumbing in dev.mjs, shared
     project redirect allowlist) — see `scripts/dev.mjs` header +
     `mey-verify-loop` discriminating-test recipe.
     Expand BOTH guarded lists together when adding seat routes; fill
     `AppSeatNav`'s `hrefs`/`labels` maps with the app's pages. Apps using
     `MeyMandalaTabs` mount `MeyAxialNav` as the top-level nav by default
     (the Avatar pattern), with the fixed mandala card below it — never a
     custom top bar; selector pages are the mandala alone at the top.
   - **appliance**: no login; owner client server-side (meychess pattern).

   **Nav law (all variants):** never hand-roll nav bars — mount
   `AppSeatNav`/`MeyAxialNav` and fill its maps; never subset the
   seven-eye origin row (a missing entry renders a dead button); never
   override dock positioning with `!important` CSS — re-voice through
   theme tokens.

   **Eyes-only law (owner directive):** the axial nav row contains
   ONLY eyes — the seven eyes plus the centre tag plate, nothing else.
   Sign-out/account controls and mode switchers (Deep/Ice, Night/Day)
   live in page, footer, or settings surfaces (e.g. an account bar in
   the AppShell footer, mounted on every page) — NEVER in the nav row.
   `AppSeatNav` (template + `seat-install.mjs` copies) exposes no
   end-of-row slot; `MeyAxialNav` has **no** `rightSlot` prop at all
   (deleted with its render path — passing one is a type error).
   This law is axial-specific: the ordinary text nav `MeyNav` keeps its
   legitimate CTA `rightSlot` (e.g. MeyDelta login/signup, MeyChess
   sync dot, MeyGateway landing pitch-deck button). Before shipping,
   `grep -rn "rightSlot" <app>/src meymatrix/ui/src/nav` must show no
   `MeyAxialNav`/`AppSeatNav` usage in your app. Tree state at this
   fix: template, MeyHero, MeyAgency, MeyMultiverse, and MeyFoundry
   copies are all eyes-only (MeyMultiverse/MeyFoundry passthrough slots
   stripped — no live caller ever passed them content), and the kit
   prop/render/test/explorer listing are deleted. `MeyNav` (text nav)
   keeps its CTA `rightSlot`.

4. Pick the theme pack: `theme=` in `AppShell.tsx` + matching
   `@import "@meymatrix/ui/themes/<pack>"` in `globals.css`. For a bespoke
   look, use skill `mey-theme-design` first.

5. Client-safe formatters live in `src/lib/format.ts` — keep server
   data modules out of client components (importing them drags
   `next/headers` into the browser bundle). Never hand-roll grouped
   numbers with `toLocaleString(locale)` — slim Node ICU throws on
   named locales; use `formatNumber`.

   **Board-types convention (round 16):** client-safe view types for
   boards/lists live in `src/lib/board-types.ts` — plain interfaces
   (and tiny pure constants), no server imports. Server fetchers
   (`src/lib/server-data.ts`) and client components both import
   shapes from `board-types.ts`; a client component must never
   import the server-data module itself — that pulls
   `next/headers` into the browser bundle and breaks the client
   build (the MeyVanguard leak this convention exists to prevent).
   `add-seat.mjs`/`new-app.mjs --seat` seed the stub; replace its
   placeholder line type with the app's real board shapes.

6. **External-API preflight (before wiring any third-party API):**
   probe each one once with curl and record the real shape/status.
   APIs churn silently — round 12: REST Countries v3.1 AND v5 both
   answered deprecated/key-gated, Frankfurter v2 404s while v1 lives,
   one Open-Meteo param 400s the whole query. Never guess five URLs
   in app code. Keyless fallbacks: REST Countries dataset via the
   jsDelivr GitHub mirror (`countriesV3.1.json`), Frankfurter v1.
   Every external card fails soft to its own unavailable state.

7. **Action navbar look (owner rule, from MeyAvatar):** display
   only — do not change interaction logic. The centre/front item
   carries the bottom tag plate under its eye; every flank shows
   plain text below its eye. The kit's `MeyAxialNav` already looks
   like this by default; agents hand-rolling bars with a plate
   under every item is the drift to avoid.

8. **Mode switcher testids (round 13) + placement:** the template
   ships no ModeSwitcher — when an app adds one, every mode button
   carries `data-testid={`mode-${value}`}` (`mode-light`, `mode-dark`)
   so browse/design-review can flip modes deterministically instead of
   guessing at duplicated header/footer controls. Do not restructure
   an existing app's switcher to add them; new switchers get them at
   birth. Mount the switcher in a page/footer/settings surface, never
   in the axial nav row (eyes-only law, §3) — a footer account bar
   carrying sign-out + the switcher is the reference placement.

9. Verify: `pnpm --filter @mey<slug>/app typecheck`, then `mey_validate`.
   The template declares `@supabase/supabase-js` — if typecheck says
   TS2307 for it, `pnpm install` was skipped, not a template gap.

10. **Template-leftover sweep (post-scaffold, before shipping):**
    `grep -rn "MeyTranscendance\|TODO\|No synced stores" <app>/src <app>/public`
    must be clean — a hit means a template token survived scaffold
    (e.g. a hand-copied file bypassing the generator's substitution).

11. **Commons keywords: probe slowly, sequentially, before seeding.**
    One query at a time with a short pause between calls — never a
    parallel burst (Commons answers bursts with empty pages and 429s).
    Treat an empty/429 result as a non-cacheable miss: wait and
    re-probe, never seed a guessed URL. Record winning queries next to
    the seed (see `mey-supabase` pre-seed audit).

12. **Delegation hygiene — one builder per directory (hard rule):**
    NEVER relaunch a same-directory builder (app scaffold, theme build,
    seat install) until the prior session is verifiably idle/finished —
    check its session outcome first, and confirm no dev server or
    generator from it still holds the tree. Two builders at once in one
    directory cost the MeyAgency build 32 minutes of file collisions
    (half-written files, clobbered scaffolds, duplicate wiring). If a
    prior session's outcome is unknown, stop and inspect (git status,
    file mtimes, its last message) — do not just spawn again louder.

13. **Verify the production service worker:** after deploy, on the
    production origin confirm exactly one registration
    (`navigator.serviceWorker.getRegistrations()` → regs = 1).
    Registration is the kit's job alone (`registerMeyServiceWorker`
    handles an already-complete document) — an app-side copy registers
    divergently and is a defect, not a fallback. Scaffolds stamp
    `public/sw.js` VERSION to `mey<slug>-66` at generation time
    (templates pin next 16.3.8 / react 19.3.1) — bump it in the same
    commit as any CSS/theme paint change thereafter.

14. **Check the Vercel project by name before any TODO bootstrap:**
    `GET /v9/projects/<name>` (team-scoped) first — a half-finished earlier
    bootstrap may already have created it. `scripts/deploy.sh` handles this
    (create 409 → GET-by-name reuse, verifies rootDirectory/framework,
    PATCHes drift, then the shared idempotent `ensure_prod_env` push) —
    never hand-roll a second create/bootstrap script, and never assume a
    `TODO_vercel_project_id` row means no project exists. Domains derive
    from the registry KEY (foundry → foundry.meyempire.com), never
    `basename(APP_REL)` (meyfoundry/web ≠ web.meyempire.com).

Never copy an existing app as a starter — the template is the contract.
