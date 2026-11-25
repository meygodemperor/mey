# Vendored MeyQR — do not edit

Byte-identical copies (verified with `diff -r`) of:

- `@meyvoid/core` → `src/qr/render.ts`, `layout.ts`, `MeyQR.tsx`

Source of truth: `pnpm-workspace/meyvoid-core-ts`. Resync with:

```bash
cp /home/annekin/meyvoid/pnpm-workspace/meyvoid-core-ts/src/qr/{render,layout}.ts /home/annekin/meyvoid/meygod/inspiration/src/qr/
cp /home/annekin/meyvoid/pnpm-workspace/meyvoid-core-ts/src/qr/MeyQR.tsx /home/annekin/meyvoid/meygod/inspiration/src/qr/
diff -r /home/annekin/meyvoid/pnpm-workspace/meyvoid-core-ts/src/qr /home/annekin/meyvoid/meygod/inspiration/src/qr --exclude=VENDORED.md
```

## Why vendored instead of imported

Same Turbopack wall as the eye (see `src/eye/VENDORED.md`): linked
packages outside the project root don't resolve at build. Lab needs
`qrcode` + `@types/qrcode` in its own `package.json`.

Note: `render.ts`/`MeyQR.tsx` import `../eye/variants`, which resolves
to this lab's vendored eye — brand geometry stays identical.
