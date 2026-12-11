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
   mey_new_component { name: "<PascalCase>", category: "control|surface|nav|identity|ambient|pattern|workbench|editor" }
   ```

   Creates `src/components/Mey<Name>.tsx`, `src/components/mey-<kebab>.css`
   with the slot header, a manifest entry, and regenerates keys/docs.

3. **Fill the contract:** the scaffold now emits the current architecture —
   server-safe (no `"use client"` unless hooks/browser APIs arrive), no
   `element` prop (themes carry identity via ambient `data-mey-theme`),
   `data-mey-<kebab>` root + `data-part` hooks, slot CSS re-derived from L2
   (`--mey-<kebab>-*`) in `@layer components` with the layer-order
   declaration first. No color utilities in markup; Tailwind for layout only.

4. **No forks for looks.** If variants need a voice, that's theme-pack CSS
   under `[data-mey-theme]` — not a second component file.

5. **Validate:**
   - `mey_validate <new-file>` (unknown tokens, legacy vars)
   - `pnpm --filter @meymatrix/ui gen:check`
   - `pnpm --filter @meymatrix/ui typecheck`
   - add a behavior test in `test/` next to the sibling suites.

6. Add an explorer stub if the component is user-facing (dev showcase).
