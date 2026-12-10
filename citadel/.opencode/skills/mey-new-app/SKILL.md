---
name: mey-new-app
description: Scaffold a new Mey app from templates/app with scripts/new-app.mjs. Use when asked to create a new website/app on @meymatrix.
metadata:
  opencode/autoinvoke: false
---

# New Mey app

1. Run the generator (ask first — it writes files and edits workspace wiring):

   ```sh
   node scripts/new-app.mjs <slug> [--theme <pack>]
   ```

   `<slug>` is the bare name (`hero` → `meyhero/`, `@meyhero/app`).
   It allocates the next free odd port, copies `templates/app`, replaces
   name/port/theme tokens, adds the `pnpm-workspace.yaml` member, a
   `projects.tsv` row, and a root `dev:<slug>` script.

2. `pnpm install`, then `pnpm dev:<slug>` and eyeball the page.

3. Choose the variant (see `templates/app/README.md`):
   - **static**: default as generated. No auth.
   - **seat**: copy `src/proxy.ts` from meyavatar (`updateSession` +
     guarded prefixes kept in sync with `src/lib/pwa.ts`), add auth routes.
   - **appliance**: no login; owner client server-side (meychess pattern).

4. Pick the theme pack: `theme=` in `AppShell.tsx` + matching
   `@import "@meymatrix/ui/themes/<pack>"` in `globals.css`. For a bespoke
   look, use skill `mey-theme-design` first.

5. Verify: `pnpm --filter @mey<slug>/app typecheck`, then `mey_validate`.

Never copy an existing app as a starter — the template is the contract.
