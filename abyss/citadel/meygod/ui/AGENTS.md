# @meygod/ui — the primitive layer

This package is the **brand-agnostic base**. Read `/mey/AGENTS.md` first; this
file adds only what is specific to `@meygod/ui`.

## The one rule

`@meygod/ui` **never imports `@meygod/core`** and resolves **no** registry
(enforced by `meygod/core/test/dep-direction.test.ts`). Primitives are pure:
they take a `brand?: string` (a CSS scope key), `cssVars`, `className`, and
`style`, and emit `data-mey-*` roots. `@meygod/core` proxies re-skin them and
may replace their implementation via `resolveMeyComponent`.

## The standard props contract

Every primitive accepts:

| Prop | Meaning |
|---|---|
| `brand` | CSS scope key → `data-mey-brand`. Core narrows to `MeyEmblem`. |
| `cssVars` | Extra CSS custom properties, merged **before** `style`. |
| `className` | Merged **last** in the class list. |
| `style` | Merged **after** tokens and `cssVars` (a call site can always win). |

Variants: closed unions (`MeySize`, `MeyTone`). A brand re-skins them, never
extends them. Export a `*Props` type for every component; use named exports.

## Adding a primitive

1. Create `src/components/Mey<Name>.tsx` with the standard props contract.
2. Emit a `data-mey-<name>` root and scope with `data-mey-brand`.
3. Export it and its `*Props` from `src/index.ts`.
4. Add a catalog entry + a demo in `src/explorer/`.
5. Run `pnpm --filter @meygod/ui typecheck` and the core contracts
   (`pnpm --filter @meygod/core test`).

## Naming

`MeySkeleton` is **loading UI**, never the app shell — the shell is `MeyShell`
(lives in `@meygod/core`). Never reuse a name across the two.

## Subpaths

`.`, `./cn`, `./types`, `./forms` (TanStack Form adapter), `./explorer`,
`./styles/ui.css`. Source-only: consumers list it in Next's `transpilePackages`.
