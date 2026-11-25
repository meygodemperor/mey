# Maker — the MeyGOD asset studio

Localhost-only admin tool. Same void, same blood-glow as landing/altar —
`MatrixBackground` + `BrandName` + `Sigil` from `@meygod/core`, Rajdhani
headings, Space Grotesk body, Space Mono labels, Ruthless Wreckin GOD.

## Run

```bash
pnpm install
pnpm dev      # http://127.0.0.1:5193 — localhost only, never 0.0.0.0
pnpm typecheck
pnpm build
```

## Core wiring (placeholder until the submodule rite)

`maker/core` will be the `meygod/core` checkout (`git submodule add
https://gitlab.com/meygod/core.git core`). Until that rite runs, point it
at the workspace checkout:

```bash
ln -s ../../core core   # placeholder; remove before `git submodule add core`
```

## Rites

- Maker-only change: commit in `maker` → bump pointer in org root.
- Core change: commit in `core` → bump `maker/core` → bump org root.
