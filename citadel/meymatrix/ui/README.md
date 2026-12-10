# @meymatrix/ui

The Mey element library: identity geometry (eye, emblems, glyphs), the
wordmark/lockup system, universal components, and theme packs. Source-only
package — consume via `workspace:*` + `transpilePackages`, compiled by the
host bundler.

**Agent entry point:** use the `meymatrix` MCP server
(`tools.meymatrix.*`, configured in `citadel/.opencode/`) or read
`docs/KIT.md` (generated from `mey.manifest.mjs`). Skills:
`meymatrix-ui` (everyday), `mey-new-component`, `mey-theme-design`.

## Starter set for a new app

```tsx
import { MeyShell, MeyButton, MeyCard, MeyWordmark } from "@meymatrix/ui";
```

The canonical globals contract lives in `templates/app/` — copy the
template (`node scripts/new-app.mjs <slug>` from citadel root) instead of
copying an app.

## Theming law

- Public vocabulary is **`theme=`** on `MeyShell`/`MeyTheme`. `element=` is
  deprecated on styleable primitives; identity is theme metadata.
- Themes are CSS packs under `src/themes/<id>/theme.css`, exported as
  `@meymatrix/ui/themes/<id>`. Components read L2 tokens (`--mey-*`, schema
  in `src/tokens.ts`) — never legacy vars directly, never per-theme forks.
- One implementation per component; differentiation = token slots +
  variants. Structural flourishes = `data-part` hooks in app CSS.
- Adding a component: manifest entry in `mey.manifest.mjs`, then
  `pnpm gen` (regenerates `src/brand/keys.gen.ts` + `docs/KIT.md`).
  `pnpm gen:check` must stay green.

## Layout

```
primitives/identity/layout/patterns (target) · today: components/, controls/,
nav/, shell/, eye/, wordmark/, title/, background/, themes/, brand/
src/tokens.ts        L2 token schema
mey.manifest.mjs     single source for registry/docs generation
scripts/gen.mjs      generator · scripts/mcp-server.mjs  agent server
```

Strict typecheck includes `noUnusedLocals/noUnusedParameters` for this
package. Tests: `pnpm --filter @meymatrix/ui test`.
