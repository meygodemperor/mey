---
name: meymatrix-ui
description: Use when building UI with @meymatrix/ui — choosing components, binding themes, writing token CSS, or validating kit usage. Prefer the meymatrix MCP tools for component/theme facts.
---

# MeyMatrix UI

The kit's facts live in the `meymatrix` MCP server (configured in
`citadel/.opencode/opencode.json`), backed by `mey.manifest.mjs`. Ask it
first; never restate component lists from memory — they drift.

## Workflow

1. **Find the component:** call `mey_components` (filter by category) before
   writing markup. If it exists, use it. `mey_component <Name>` gives its
   import path, token slots, and a usage snippet.
2. **Bind a theme:** `<MeyShell theme="porcelain">` or `<MeyTheme theme="way">`
   for islands. Identity (eye/emblem/glyph) comes from theme metadata —
   never pass `element=` to styleable primitives (deprecated).
3. **Token law:** components read `--mey-*` (L2) only. Themes declare L2;
   apps may add app CSS under `[data-mey-theme="<pack>"]`. Never set legacy
   `--color-accent`/`--primary` inline to re-skin; set `--mey-accent`.
4. **Look vs layout:** CSS/`data-mey-*` owns look (color, type, shape,
   shadow); Tailwind utilities own layout. Never Tailwind for brand color.
5. **Structural flourishes** (MeyCult-style card flares): style a
   `data-part`/`data-variant` hook in app CSS, or own the markup. Never
   fork a Mey component for a look — voices live in theme packs.
6. **Validate before finishing:** `mey_validate` (whole kit) or
   `mey_validate <file>` for one file. Fix every issue it reports.
   For themes also run `mey_pack_check <id>` (completeness, contrast,
   voice coverage). For anything visual, screenshot it — validate
   checks contracts, only screenshots judge looks. Theme iteration
   surface: `/showcase/theme-check?theme=<id>&mode=<mode>` in the dev
   showcase (every component as a fixture, Inspire panel on top).
   If a tool you expect is missing from your catalog (stale session),
   drive the server directly: pipe JSON-RPC lines to
   `node meymatrix/ui/scripts/mcp-server.mjs`.
   Screenshot mechanics (browse signatures, path-less captures,
   clickByText, `snapshot({within})`) live in skill `mey-design-review`
   → "Browse recipes" — follow those recipes verbatim.

## Creating things

- New component → skill `mey-new-component`
- New element/eye → skill `mey-new-element`
- New app → skill `mey-new-app`
- New theme (design + implement) → skill `mey-theme-design`
- Recreate a reference site's look → skill `mey-recreate`
- Reviewing a builder sub-agent's finished work → skill `mey-design-review`

## Hard rules

- Kit never imports apps; apps never import each other.
- Root imports (`@meymatrix/ui`) preferred; subpaths only where the
  manifest lists them (`button`, `card`, `themes/<pack>`, …).
- One implementation per component. Differentiation is tokens + variants.
