# @meygod/core — the core library

Read `/mey/AGENTS.md` first. This file adds what is specific to `@meygod/core`.

## Responsibilities

Tokens, the MeyEye sigil system, the **brand registry** (`registerBrand`,
`BUILTIN_BRANDS`, `getBrand`, `listBrands`, `resolveMeyComponent`), the
customize engine, `MeyShell`, and every `Mey*` **proxy** component. Core may
depend on `@meygod/ui` (it skins the primitives); `@meygod/ui` may never
depend on core.

## The two identity axes

- `brand` (type `MeyEmblem`) — the enterprise/theme axis: `"meygod" | "vanguard"
  | "meycult" | "meyfoundry"`.
- `brand` on `MeyEye` (type `MeyEyeBrand`) — the sigil geometry axis: the 7
  sigils (`"god" | "cult" | "buddy" | "hero" | "foundry" | "empire" | "vanguard"`).

Both props are named `brand`; the **type** disambiguates.

## Adding / extending a brand

Re-skin (cssVars) → re-style (nav/background/inspiration) → re-build
(`components` override). Register from the brand core package in a module that
is always imported. Never fork a `Mey*` component.

## Commands

- `pnpm --filter @meygod/core typecheck`
- `pnpm --filter @meygod/core test` — Layer A contracts (registry, cssVars,
  dependency direction).
- `pnpm --filter @meygod/core tokens:build` — validate `tokens/tokens.json`
  against `styles/theme.css` + `src/tokens.ts`.

## Fonts (catalog vs load)

- `MEY_FONT_REGISTRY` is the **catalog** (dev: offer everything in the picker).
- `meyFontLoadPlan(brand, config)` derives the **minimal production load set**
  from the brand's `stage.fonts` + the app's `defaults`. Load only those faces
  in `layout.tsx` for production; a missing face falls back to the role var.
- `--font-load-*` is the only load contract; role vars are wired from it.
