---
name: mey-new-app
description: Scaffold a new Mey app from templates/app with scripts/new-app.mjs. Use when asked to create a new website/app on @meymatrix.
metadata:
  opencode/autoinvoke: false
---

# New Mey app

1. Run the generator (ask first — it writes files and edits workspace wiring):

   ```sh
   node scripts/new-app.mjs <slug> [--theme <pack>] [--workbench]
   ```

   `--workbench` scaffolds a full-bleed editor frame (EditorShell +
   Workbench + activity/status bars, no nav/footer/PWA banner) instead
   of the marketing shell — use it for tool/editor-shaped apps.

   `<slug>` is the bare name (`hero` → `meyhero/`, `@meyhero/app`).
   It allocates the next free odd port, copies `templates/app`, replaces
   name/port/theme tokens, adds the `pnpm-workspace.yaml` member, a
   `projects.tsv` row, and a root `dev:<slug>` script.

2. `pnpm install`, then check ports before starting anything
   (`ss -ltnp | grep -E ':(3105|311[0-9])'` — one dev server at a time
   on this machine; stop showcase/helper servers first), then
   `pnpm dev:<slug>`, curl-wait for 200, and screenshot the page
   before building on it.

3. Choose the variant (see `templates/app/README.md`):
   - **static**: default as generated. No auth.
   - **seat**: copy `src/proxy.ts` from meyavatar (`updateSession` +
     guarded prefixes kept in sync with `src/lib/pwa.ts`), add auth routes.
   - **appliance**: no login; owner client server-side (meychess pattern).

4. Pick the theme pack: `theme=` in `AppShell.tsx` + matching
   `@import "@meymatrix/ui/themes/<pack>"` in `globals.css`. For a bespoke
   look, use skill `mey-theme-design` first.

5. Client-safe formatters live in `src/lib/format.ts` — keep server
   data modules out of client components (importing them drags
   `next/headers` into the browser bundle). Never hand-roll grouped
   numbers with `toLocaleString(locale)` — slim Node ICU throws on
   named locales; use `formatNumber`.

6. Verify: `pnpm --filter @mey<slug>/app typecheck`, then `mey_validate`.

Never copy an existing app as a starter — the template is the contract.
