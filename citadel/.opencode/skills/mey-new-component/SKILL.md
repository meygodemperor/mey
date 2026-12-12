---
name: mey-new-component
description: Add a new @meymatrix/ui component via the mey_new_component MCP tool. Use when asked to create a new Mey component.
metadata:
  opencode/autoinvoke: false
---

# New Mey component

1. **Check first:** `mey_components` (and `mey_component` on near-matches).
   Reuse or extend-by-variant beats a new component every time.

2. **Scaffold** (write tool — approval required):

   ```
   mey_new_component { name: "<PascalCase>", category: "control|surface|nav|identity|ambient|pattern|workbench|editor|icon" }
   ```

   Creates `src/components/Mey<Name>.tsx`, `src/components/mey-<kebab>.css`
   with the slot header, a manifest entry, and regenerates keys/docs.

3. **Fill the contract:** the scaffold now emits the current architecture —
   no `element` prop (themes carry identity via ambient `data-mey-theme`),
   `data-mey-<kebab>` root + `data-part` hooks, slot CSS re-derived from L2
   (`--mey-<kebab>-*`) in `@layer components` with the layer-order
   declaration first. No color utilities in markup; Tailwind for layout only.
   **Client or server?** If the component takes callbacks (onChange,
   onSelect, onSeek…) or renders buttons with internal handlers, it MUST
   be a client component (`"use client"` + bump the RSC budget in
   test/rsc-boundary.test.ts with a reason) — as a server component its
   handlers fail serialization across client boundaries at runtime.
   Anchors/presentational-only = server-safe.

4. **No forks for looks.** If variants need a voice, that's theme-pack CSS
   under `[data-mey-theme]` — not a second component file.

5. **Validate — in this order, always:**
   - **Gen-order rule:** whenever `mey.manifest.mjs` or any `*Props`
     interface changed, run `pnpm --filter @meymatrix/ui gen` FIRST,
     then validate/typecheck/test. Testing against stale
     `props.gen.json`/`keys.gen.ts` is the stale loop this order kills
     (`mey_new_component` already runs gen for you — re-run it yourself
     after scaffold-time edits to the manifest or props).
   - `mey_validate <new-file>` (file-scoped: unknown tokens, legacy
     vars; whole-kit findings ride in `globalIssues`, never fail this)
   - `pnpm --filter @meymatrix/ui gen:check`
   - `pnpm --filter @meymatrix/ui typecheck`
   - add a behavior test in `test/` next to the sibling suites.

6. Add a fixture for it on the theme-check page
   (`meymatrix/dev/src/app/showcase/theme-check/page.tsx`, in its
   category section; interactive ones belong in `demos.tsx`) so every
   future pack gets screenshot-checked against it automatically.

## Registration — the 8 surfaces

A component is registered only when all eight land (a missed barrel =
importable from nowhere; the scaffold does 1–4 + 6, you confirm + do
5/7/8):

1. `src/components/Mey<Name>.tsx` + co-located `mey-<kebab>.css` slot sheet
2. `mey.manifest.mjs` `entries` entry (category, subpath, css, description)
3. `src/components/index.ts` barrel export
4. `src/index.ts` root barrel export
5. `package.json` `exports` subpath `./<subpath>` — when the component
   has its own subpath (not every component does)
6. Generated artifacts fresh: `pnpm --filter @meymatrix/ui gen`
   (`keys.gen.ts`, `docs/KIT.md`, `props.gen.json`, `packs.gen.ts`),
   proven by `gen:check`
7. Behavior/render test in `test/` next to the sibling suites
8. Visual fixture: theme-check page/demos entry **and** an explorer
   `registry.tsx` entry (props with controls + `renderTest`)

Skill-only surfaces (MCP server tool lists, this skill) are not
registration surfaces — don't invent a ninth.

## Round 11 additions

- **HTMLAttributes collisions**: extending `HTMLAttributes<...>`
  while declaring `onChange`/`value`/`onSelect` props needs
  `Omit<...>` (MeyModelPicker TS2430). Check your prop names
  against the host element's handlers before writing the impl.
- **390px or it didn't happen**: every component gets a mobile
  check (overflow probe in mey-recreate) and, where labels can
  truncate, split spans the small-screen CSS can hide (model
  picker provider pattern) instead of one long string.
- **Chat family decision table**: docs/CHAT.md in @meymatrix/ui
  (MeyComposer vs MeyChatComposer, MeyToolCallCard vs MeyToolCall
  vs MeyToolRun) — read it before adding a chat-adjacent component.
- **Deterministic formatting**: use kit `formatNumber` /
  `formatDateShort` (manual grouping, locale-free) — never
  `toLocaleString(namedLocale)` in client components (slim ICU
  throws; SSR/client mismatch shows as hydration errors).
