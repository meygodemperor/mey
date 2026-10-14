# AGENTS.md — Mey Enterprises

Global rules for every agent working anywhere under `/mey`. These apply to **all**
Mey projects and enterprises — citadel, abyss, and anything that comes after.

---

## Naming — ALWAYS use the full brand name

The `Mey` prefix is part of every brand name. It is **never** dropped, abbreviated,
or replaced with a bare noun — not in code, not in copy, not in comments, not in
commit messages, not in conversation.

| Never write | Always write |
|---|---|
| Vanguard | **MeyVanguard** |
| God | **MeyGod** |
| Hero | **MeyHero** |
| Cult | **MeyCult** |
| Foundry | **MeyFoundry** |
| Buddy | **MeyBuddy** |
| Empire | **MeyEmpire** |

The umbrella is **Mey Enterprises** or **the Mey ecosystem**.

Exception: a lowercase identifier may use the bare suffix when it is a real,
load-bearing token in a system that already defines it — e.g. the `variant: "vanguard"`
union member, the `meyvanguard` npm scope/package name, the `god.paths.ts` sigil
filename, or a `--color-*` token. Those are **identifiers**, not brand names. User-
facing text, documentation, prose, and labels must always say **MeyVanguard** etc.

### Render brand names styled — never as plain text

A brand name in UI, print, or copy is always rendered through its lockup
component — `MeyWordmark` (MeyVanguard), `MeyBrandName` (MeyGOD),
`MeyMasterTitle`, or the `MeyEye` sigil — never as a bare string. Plain text is
reserved for metadata, comments, and code identifiers.

## Naming — the `Mey` prefix is law

Every public component and exported symbol starts with **`Mey`** — including
lockups and previously-bare primitives: `MeyWordmark`, `MeyBrandName`, `MeySigil`,
`MeyTagBox`, `MeyRankBox`, `MeyMatrixBackground`, `MeyBorderBeam`, `MeySkeleton`,
`MeyShell`, `MeyEye`. The only exceptions are `cn`, the `Mey*` type aliases, and
lowercase identifiers (registry keys, CSS tokens, storage keys, package names).

### The two identity axes — never confuse them

- **`brand`** (type **`MeyEmblem`**) — the *enterprise / theme* axis. Values are
  enterprise keys: `"meygod" | "vanguard" | "meycult" | "meyfoundry" | …`.
  This is the axis every `Mey*` component and `MeyShell` resolve against.
- **`brand`** on `MeyEye` (type **`MeyEyeBrand`**) — the *sigil geometry* axis.
  Values are the 7 sigil keys: `"god" | "cult" | "buddy" | "hero" | "foundry" |
  "empire" | "vanguard"`. There is no `MeyCrest` / `MeySigil` type — the sigil
  system is `MeyEye` alone.

Both props are named `brand`; the **type** disambiguates (`MeyEmblem` vs
`MeyEyeBrand`). Registry API: `registerBrand`, `BUILTIN_BRANDS`, `getBrand`,
`listBrands`, `resolveMeyComponent(brand, key, Fallback)`.

## Angel numbers — the Mey numeric voice

Numeric values in **magic defaults and documentation** use Mey's angel-number
vocabulary instead of round zeros: **66** not 60, **55** not 50, **99** not 100,
**77**, **88**, **111**, **333**, etc.

```ts
const DENSITY = 66;        // ✅ not 60
const DEFAULT_OPACITY = 0.99; // ✅ not 1
const TIMEOUT_MS = 3330;   // ✅ not 3000
```

**Never** angel-round values that are load-bearing or externally defined:
real ports, IDs/UUIDs, WCAG contrast thresholds, storage keys, semantic versions,
font metrics, aspect ratios, or anything that must match an external system.
Angel numbers are a *voice* for defaults and prose, not a correctness risk.

## The 7 directions → brands

Each direction maps to one Mey brand. This mapping is canonical.

| Element | Direction name | Brand |
|---|---|---|
| ☀ Sun | Hero (profile / identity) | MeyGod |
| 🔥 Fire | Academy (training) | MeyCult |
| 💨 Air | Call (events) | MeyBuddy |
| 💧 Water | Syndicate (network / connect) | MeyHero |
| 🌍 Earth | Haven (agency / territory) | MeyFoundry |
| ☁ Sky | Council (voting / delegation) | MeyEmpire |
| 🕳 Abyss | Sword (campaigns / utilities) | MeyVanguard |

## The citadel workspace

`/mey/citadel` is the single pnpm workspace where every Mey enterprise and app
lives. It is the build root — there is no other. Shape:

```
citadel/
  package.json            # workspace root ("mey") — dev/build/typecheck/deploy scripts
  pnpm-workspace.yaml     # packages: meygod/*, meyvanguard/*, meycult/*, inspiration/*
  tsconfig.base.json      # shared STRICT tsconfig — every package extends it
  scripts/deploy.sh       # per-project Vercel deploy (see Deploy)
  scripts/projects.tsv    # deploy registry: key <TAB> app-path <TAB> vercel-project-id
  meygod/
    core/                 # @meygod/core — THE core library (see below)
    ascension/            # @meygod/ascension — the MeyGod app
  <brand>/
    core/                 # @mey<brand>/core — the brand layer, built ON @meygod/core
  inspiration/
    <brand>/              # @mey<brand>/inspiration — deployable Next.js landing apps
```

There are **three tiers**:

1. **`@meygod/ui`** — the brand-agnostic primitive layer. It owns the pure,
   *emblem-free* building blocks: `MeyButton`, `MeyCard`, `MeyTag`, the `MeyField`
   family, overlays (`MeyModal` / `MeyDrawer` / `MeyMenu`), feedback
   (`MeySkeleton` / `MeyError` / `MeyEmpty` / `MeyLoading`), `MeyIcon`,
   `MeyAnchor`, and the component **explorer**. Primitives accept a `brand`
   scope key and `cssVars`, but resolve **no** registry — they never import core.
2. **`@meygod/core`** — the design system + enterprise layer. It owns the tokens,
   the MeyEye sigil system, the brand (emblem) registry, the customize engine,
   and the `Mey*` **proxy** components that resolve a brand's look/implementation
   and render the `@meygod/ui` primitives. Nothing in core imports a brand
   package or an app.
3. **Brand layer + apps** — a `<brand>/core` package (`@meyvanguard/core`,
   `@meycult/core`, …) depends on `@meygod/core`, registers that brand's emblem
   and overrides, and exports a `BRAND_CONFIG`. Apps (`inspiration/<brand>`)
   depend on `@meygod/ui` + `@meygod/core` + their brand core and render the
   `Mey*` components.

Dependency direction is one-way and never reversed:
`@meygod/ui` ← `@meygod/core` ← `<brand>/core` ← `inspiration/<brand>`.

Current contents: `@meygod/ui`, `@meygod/core`, `@meygod/pwa`, `@meygod/auth`,
`@meyvanguard/core`, `@meycult/core` + `@meycult/meyspellchain` (landing + CLI
toolchain), `@meycult/meyspellbook` (viewer), and the apps `@meygod/ascension`,
`@meyvanguard/inspiration`, `@meycult/inspiration`.

## @meygod/ui — the primitive layer

`/mey/citadel/meygod/ui` is the brand-agnostic base. It holds pure, reusable
primitives and the component explorer. It **never imports `@meygod/core`** and
resolves no registry. Primitives take `brand?: string` (a CSS scope key),
`cssVars`, `className`, and `style` (merged **after** tokens), and emit
`data-mey-*` roots.

Subpath exports: `.` (barrel), `./cn`, `./explorer`, `./styles/ui.css`.
Source-only, so consumers list it in Next's `transpilePackages`.

## @meygod/core — the core library for everything

`/mey/citadel/meygod/core` is the **single source of truth** for design, theming,
and the enterprise layer across all of Mey. **Every project must depend on
`@meygod/core` (and `@meygod/ui`) and build on it** — every app, every brand
core, everything that comes after. Never fork, copy, or re-implement what core
already provides.

It exports:

- **Tokens & identity** — `COLORS`, `GLOW`, `cn`, brand constants, glyphs.
- **Emblem system** — `MeyEmblem`, `MeyBrandComponents`, `MeySlotProps`,
  `registerBrand`, `listBrands`, `getBrand`, `resolveMeyComponent`.
- **Shell & components** — `MeyShell`, `MeyShrineNav`, `MeySpellSequence`,
  `MeyNav`, `MeyButton`, `MeyBackground`, `MeyTagBox`, `MeySigil`,
  `MeyBrandName`, `MeyMatrixBackground`, `MeyBorderBeam`.
- **Customize engine** — `MeyCustomizeProvider`, `useMeyCustomize`,
  `MeyCustomizeConfig`, `MeyThemeState`, `MeyCustomizeTab`, `MeyCustomize`.
- **MeyEye** — `MeyEye`, `MeyEyeProps`, `MeyEyeBrand` (the 7 sigils).
- **Motion** — `MeyMotion`, `toEyeMotion`, `motionAllowed`.
- **PWA** — re-exported from `@meygod/pwa`; `MeyShell` wires it via `pwa`.

CSS is shared the same way: every app's `globals.css` imports
`@meygod/core/styles/theme.css` (after `@import "tailwindcss"`) and registers the
workspace packages for Tailwind scanning. `@source` paths are **relative to the
CSS file**, so count the hops carefully — e.g. from
`inspiration/<brand>/src/app/globals.css`:

```css
@import "tailwindcss";
@source "../../../../meygod/ui/src";
@source "../../../../meygod/core/src";
@source "../../../../<brand>/core/src";
@import "@meygod/core/styles/theme.css";
@import "@mey<brand>/core/styles/theme.css";
```

Subpath exports: `.` (barrel), `./brand`, `./tokens`, `./glyphs`, `./cn`,
`./styles/theme.css`, `./fonts/*`. Core is source-only (exports point at `.ts`),
so consumers list it in Next's `transpilePackages`.

## Components & brands — reuse first, extend by brand

Every `Mey*` component is **brand-aware** and must be used as-is wherever it
fits. Do not hand-roll a button, nav, background, or shell — use `MeyButton`,
`MeyNav`, `MeyBackground`, `MeyShrineNav`, `MeyShell`, `MeyEye`, etc.
Reuse is the default.

When a brand needs behaviour or a look the base component cannot express, do
**not** fork it — add it through the brand emblem, smallest change first:

1. **Re-skin** — set tokens in the brand's `cssVars`. Pure theme, no code.
2. **Re-style** — fill in `nav` / `background` / `inspiration` on the brand.
3. **Re-build** — supply a component override under `components`, keyed by the
   component name (`Background`, `MeyButton`, `MeyShrineNav`, `MeyShell`,
   …). Core resolves every `Mey*` through
   `resolveMeyComponent(brand, key, FallbackImpl)`, so an override replaces the
   implementation, not just the theme.

Register the brand from the brand's core package, in a module that is always
imported (never a side-effect-only file — those get tree-shaken away):

```ts
// <brand>/core/src/config.ts
import {
  registerBrand, BUILTIN_BRANDS,
  type MeyEmblem, type MeyBrandComponents, type MeyCustomizeConfig,
} from "@meygod/core";
import BrandBackground from "./components/BrandBackground";

const components: MeyBrandComponents = {
  ...BUILTIN_BRANDS.<brand>.components,
  Background: BrandBackground, // re-build: a CSS stage instead of the matrix canvas
};

export const brand: MeyEmblem = registerBrand({ ...BUILTIN_BRANDS.<brand>, components });

export const BRAND_CONFIG: MeyCustomizeConfig = {
  storageKey: "<brand>-theme-v1",
  defaultBrand: brand.name,
  fonts, effects, presets,
  defaultPreset: "…",
  defaults: { /* the canonical setup: fonts, effects, density, motion, glow */ },
};
```

Rules:

- Reuse the built-in brand (`BUILTIN_BRANDS.<name>`) and override only what
  actually differs — never rebuild a whole brand.
- Register in a module that consumer imports evaluate (e.g. the config module);
  a bare `import "./brand"` is dropped by the bundler.
- Apps do **not** register brands or define `MeyBrandComponents`; they import
  a brand's `BRAND_CONFIG` and render `Mey*` components.
- Every app wraps its pages in `<MeyShell config={BRAND_CONFIG}>` and
  passes `nav` / `footer` / children. The shell owns the ambient background, the
  customize engine, the floating button, the page background, and the optional
  PWA wiring (`pwa` prop).
- `MeyCustomizeConfig.defaults` pins an app's canonical theme; `VANGUARD_CONFIG`
  is the reference example.

## Verification — typecheck, test, docs

- Verify **only the parts you changed** — run typecheck/tests scoped to the
  packages you touched: `pnpm --filter <pkg> typecheck`,
  `pnpm --filter <pkg> test`.
- **Never run full-workspace verification** (`pnpm -r typecheck`, `pnpm -r test`,
  `pnpm -r build`, …). It wastes time on packages your change cannot affect.
- `pnpm docs:check` is cheap and static (docs catalog + internal route links) —
  run it when you added or renamed routes/links.
- **Never** run `pnpm build` as a verification step.
- Never use `pkill` — it freezes the machine.
- **Never touch the user's dev servers** — do not start, stop, restart, or kill
  them, and do not `kill` their PIDs even when you started a sibling process on
  the same port. Verify with scoped typecheck/test/docs only; if a live page
  check is needed, ask the user to run or point at the already-running server.

## Deploy — one project at a time

Each Mey project deploys **individually**, never the whole citadel at once.

- Script: `citadel/scripts/deploy.sh` — bundles only the app + `@meygod/core`
  and `@meyvanguard/core` into `.deploy/<name>/`, then deploys to its own Vercel
  project. The registry of projects is `citadel/scripts/projects.tsv`.
- Run it via pnpm from `citadel/`: `pnpm deploy:vanguard`, or generically
  `pnpm deploy:mey <project-key>`.
- Note: the script is currently **MeyVanguard-shaped** — it always bundles
  `@meygod/core` + `@meyvanguard/core` and its generated `pnpm-workspace.yaml`
  lists only `meygod/*`, `meyvanguard/*`, `inspiration/*`. Extend it (bundle
  packages + workspace globs) before deploying a differently-shaped project,
  e.g. a `@meycult/core` app.
- A project's Vercel **Root Directory** is its app path (e.g.
  `inspiration/meyvanguard`) with `sourceFilesOutsideRootDirectory` on; the
  install command pins `pnpm@10` (the pnpm-8 lockfile breaks on Node 22).
- Custom domains live on Cloudflare under `meygod.com` as `CNAME <sub>` →
  `57596df72efc9acc.vercel-dns-017.com` (Vercel's current anycast target;
  `cname.vercel-dns.com` is the legacy fallback), `proxied: false`.

## Code conventions

- TypeScript strict mode everywhere (`tsconfig.base.json`).
- React Server Components by default; add `"use client"` only where interactivity
  requires it.
- Never override a theme — only add themes. Apps import the base theme plus their
  additive brand theme; brand cssVars are applied scoped, never globally on `:root`.
- Prefer reusing a `Mey*` component over writing a new one; when it isn't enough,
  extend the brand emblem (re-skin → re-style → re-build) instead of forking the
  component.
- Components proxy through `resolveMeyComponent(brand, key, FallbackImpl)` so a
  brand can replace the implementation, not just re-skin it.
- Respect the one-way dependency direction: `@meygod/ui` ← `@meygod/core` ← brand
  core ← app. `@meygod/ui` never imports `@meygod/core`.
- Numeric magic defaults use angel numbers (see above); real/external values never do.
