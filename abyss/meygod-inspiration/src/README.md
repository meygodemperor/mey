# MeyGOD inspiration — frontend design lab

Standalone Next.js lab (port 3102). No backend, no login, no core dep.
Lock the look here, then build `ascension/` to match.

```bash
pnpm install && pnpm dev      # http://localhost:3102
pnpm typecheck && pnpm build
```

- Theme: white void, blood-red accent. Customize panel in the navbar
  (fonts, accent, FX, glow) persists to `meygod-theme-v1`; copy the setup
  to freeze a direction.
- Hero sigil is the 2D `public/logo.svg` (copied from `origin/landing`).
  3D is abandoned — do not add three.js to this tree.
- Sections mirror the live homepage shape (hero → creed → vigil →
  grimoire) as static teasers only.
