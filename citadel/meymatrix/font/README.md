# @meymatrix/font

The Mey faces: vendored fontsource imports behind a single CSS export.
One import wires every brand voice (Rajdhani, Oswald, Space Grotesk,
Chakra Petch, Egyptian Hieroglyphs, Permanent Marker + self-hosted
Ruthless Wreckin).

## Use

```css
@import "@meymatrix/font/css";
```

Apps usually prefer `next/font` for the faces they actually render
(`--font-oswald` etc. variables) and import this sheet only for the long
tail (hieroglyphs, display faces). Pick one strategy per app — loading
the same family from both sources is the known double-download trap.

## Files

- `css.css` — the sheet (fontsource imports + Ruthless Wreckin @font-face).
- `fonts/` — self-hosted faces. `RuthlessWreckinOne-7YlK.ttf` is used by
  `css.css`; the remaining `.woff2` files are reserved for future faces.
- `index.d.ts` + `tsconfig.json` — so the package participates in the
  workspace `typecheck` contract despite shipping only CSS.
