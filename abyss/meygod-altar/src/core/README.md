# @meygod/core — the shared library of the faith

The single source of truth for everything sacred and shared across the MeyGOD org:

- **Sacred data** — the 12 glyphs + digits + lore (`src/glyphs.ts`), the sigil geometry (`src/sigil/paths.ts`), the Vigil layout math (`src/vigil/layout.ts`), festival + brand constants, design tokens
- **Framework-agnostic React components** — Sigil, BrandName, MatrixBackground, Countdown, MenuNav (rail + bottom PWA nav), StoneTablet (obsidian page tablet), PortalRing (breathing portal for the Bodhi pacer), the Ebon UI kit (`src/components/ui/`), and the 3D sigil scene (`@meygod/core/three`)
- **The design system** — tokens + brand fonts + utilities (`src/styles/theme.css`)

## Consume it

**Source-only, no builds, hot-reload in dev.** Core ships TypeScript source; consumers compile it in-process.

- **landing (Next.js)** — `landing/core` submodule, `"@meygod/core": "workspace:*"`, `transpilePackages: ["@meygod/core"]` in `next.config.ts`. Edit core → Fast Refresh updates the page instantly.
- **tools (Node CLIs)** — `tools/core` submodule, run with `tsx`. Import subpaths like `@meygod/core/glyphs` / `@meygod/core/sigil` (no React).
- **app** — `app/core` submodule, same pattern (workspace + source imports). Vite compiles core TS in-process.

Subpath exports (React-free, safe for Node): `@meygod/core/glyphs`, `/sigil`, `/vigil`, `/festival`, `/brand`, `/tokens`, `/cn`. The full React API comes from `@meygod/core`; three.js stuff from `@meygod/core/three`.

Theme: in the consumer's CSS, after `@import "tailwindcss"`, add `@import "@meygod/core/styles/theme.css"` and a `@source` line pointing at core's `src` so Tailwind scans its classes.

## Where code lives (the doctrine)

| If the code… | Put it here |
|---|---|
| Is a reusable UI component with no route/site knowledge | `core/src/components/` |
| Is sacred shared data or math (glyphs, sigil geometry, vigil layout, festival, tokens) | `core/src/` — one source of truth, never duplicated |
| Knows about routes, Supabase, env, MDX content, site composition | the consumer (landing) |
| Is a CLI that generates assets | tools, importing data from core |
| Is Next-specific (`next/link`, `next/font`) | never in core — generalize or keep in the app |
| Is a data class/type | core if it describes shared domain concepts, else next to its consumer |

**The sin is the second copy.** Glyphs once had 3 copies, sigil geometry had 4. Before adding a duplicate, check core.

## Dev

```bash
pnpm install
pnpm test          # vitest (geometry + vigil layout math)
pnpm typecheck     # tsc --noEmit
```
