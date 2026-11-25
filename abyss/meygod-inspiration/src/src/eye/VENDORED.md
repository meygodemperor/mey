# Vendored MeyEye — do not edit

Byte-identical copies (verified with `diff -r`) of:

- `@meyvoid/core` → `src/eye/MeyEye.tsx`, `gaze.tsx`, `index.ts`, `variants.ts`
- `@meyvoid/core` → `src/sigils/*.paths.ts` (all 7 brand geometries)

Source of truth: `pnpm-workspace/meyvoid-core-ts`. Resync with:

```bash
CORE=/home/annekin/meyvoid/pnpm-workspace/meyvoid-core-ts/src
LAB=/home/annekin/meyvoid/meygod/inspiration/src
cp "$CORE"/eye/{MeyEye.tsx,gaze.tsx,index.ts,variants.ts} "$LAB"/eye/
cp "$CORE"/sigils/*.paths.ts "$LAB"/sigils/
diff -r "$CORE"/eye "$LAB"/eye && echo OK
```

## Why vendored instead of imported

Turbopack cannot resolve `exports` subpaths from a linked package that
lives outside the Next project root (`link:../../pnpm-workspace/...`).
Typecheck passes (tsc follows the symlink fine) but `next build` fails
with `Module not found: Can't resolve '@meyvoid/core/eye'`. Same reason
`meyhero/inspiration` vendors `HeroEye.tsx` locally. When ascension
consumes the eye properly (core as an in-root submodule, like its
`@meygod/core`), this vendor copy goes away.
