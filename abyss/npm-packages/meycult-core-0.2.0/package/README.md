# @meycult/core

Shared core for the MeyCult monorepo — single source of truth for theme, brand,
Supabase/auth factories, and lib helpers. **Source-only, no build step.**
Consumers compile it in-process (`transpilePackages` in web, direct Vite import in app).

## Consume

```ts
import { Sigil, Logo, BrandName, LaunchButton, CornerGlow } from '@meycult/core'
import { COLORS } from '@meycult/core/tokens'
import { cn } from '@meycult/core/cn'
```

```css
/* app entry CSS (web/src/app/globals.css, app/src/index.css) */
@import "@meycult/core/styles/theme.css";
@source "../../../core/src"; /* Tailwind v4 class detection — path relative to the CSS file */
```

```ts
// next.config.ts (web only)
transpilePackages: ['@meycult/core']
```

## What's inside

| Path | Owns |
|---|---|
| `styles/theme.css` | Full yellow theme: `@theme` tokens, base, utilities, `.brand-cult`, corner glows, sections, cards. Self-hosts New Rocker via `@font-face` (`--font-cult`) — identical in Next.js and Vite |
| `fonts/` | `NewRocker-Regular.woff2` (self-hosted, no Google Fonts request) |
| `tokens.ts` | TS mirror (`COLORS`, `GLOW`, `FONTS`) for canvas/tests |
| `brand/` | `Sigil`, `Logo`, `BrandName`, `TokenIcons` (`basePath` prop, default `/products`), `LaunchButton`, `CornerGlow`, `GodEmperorBrand` |
| `ui/` | `card`, `shimmer-button`, `animated-shiny-text`, `Callout` (react/cn/lucide only — no motion/cva/radix) |
| `shell/types.ts` | `NavLink`, injectable `LinkComponent` (next/link vs react-router) |
| `supabase/` | `browser` (chunked cross-subdomain cookies), `server` + `proxy` + `callback` (Next.js) |
| `auth/` | `SessionProfile`, framework-free `RequireAuth` gate |
| `lib/` | `formatPrice(cents, currency)`, `isAbsoluteUrl`/`resolveImage`, `createPersistStore` (zustand) |

## Conventions (match @meygod/core, @meybuddy/core)

- `main`/`types` point at `./src/index.ts` — never build, never publish.
- Every new module must be re-exported from `src/index.ts`.
- Brand PNGs (`influence.png`, `fate.png`) stay in each host's `public/products/`.
- `pnpm --filter @meycult/core typecheck`
