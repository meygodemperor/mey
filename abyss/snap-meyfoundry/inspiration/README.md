# MeyFoundry Inspiration

Experimental playground — mirrors `~/workspace/meybuddy/inspiration`.
The base app stays the stable old site; all new design work happens here.

## Run

```sh
pnpm --dir inspiration dev   # http://localhost:3001
```

`node_modules` is a symlink to the parent app's install (same Next/React/three
versions, no duplicate download). If it misbehaves, delete the symlink and run
`pnpm --dir inspiration install`.

## What's inside (not in base)

- Hero logo (`public/logo.svg`, cleaned export of `assets/inkscape/logo.svg`:
  purple `#cc00ff` compass + square with eye, 8KB) + favicon + header mark,
  sized like MeyBuddy's hero (`w-[220px] sm:w-[440px]`, glow via `--mark-glow`)
- Purple `Foundry` wordmark (same `#cc00ff` as the compass), glyph-masked
  shine sweep on the hero (shine only ever touches letterforms)
- Style Lab (palette button, bottom-right): Mey/Foundry/heading/body fonts,
  accent, Foundry scale/overlap/spacing/color, logo glow, void tint,
  mesh + blueprint background, 3D-models toggle, presets, copy setup
- Masonic blueprint grid (geometry motif removed) + mesh-pulse background,
  driven by `FoundryStage` CSS vars
  (`src/components/BlueprintGrid.tsx`, `MeshPulse.tsx`, `FoundryStage.tsx`,
  `src/stores/foundryTheme.ts`)
- PlaCanvas crash guard (shared with base): canvases mount only near the
  viewport, with an error boundary fallback
- Poster-first 3D (`PlaCanvasWrapper` `posterSrc`): pre-rendered PNGs show
  by default while the live canvas loads, and on any failure; a lab toggle
  forces posters site-wide. Missing posters degrade to the logo mark.

## Posters: capture in a real browser

Headless SwiftShader loses GLB WebGL contexts, so posters are captured
in a real browser (dev-only `/capture` route, not linked in the site):

1. `pnpm --dir inspiration dev` (port 3001)
2. Open http://localhost:3001/capture
3. Click **Capture all** (or step through presets + Download PNG)
4. Move the 6 downloads into `inspiration/public/posters/`:
   `qKICY6xla2-ff3b30.png`, `qKICY6xla2-ff9500.png`,
   `Kr4kr7OCCQ-ffcc02.png`, `VBvzjFIYws-4cd964.png`,
   `50sLsNkFOa-5ac8fa.png`, `7img3RnfCzZ-5856d6.png`
   (homepage `posterSrc` props already point at these paths)
