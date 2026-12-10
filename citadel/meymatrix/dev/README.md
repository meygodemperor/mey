# @meymatrix/dev

The kit showcase and proving ground — a Next.js **app**, not a library
package (despite the `@meymatrix/` scope). Nothing depends on it; it
depends on `@meymatrix/ui` + `@meymatrix/font` only.

What lives here:

- Component explorer/docs (`src/app/docs`, `src/components/dev-*`)
- Customize-panel experiments (the only consumer of `MeyShell config=`)
- Print-asset routes (`src/app/assets/*` — covers, pamphlets, wordmarks)

Read it to see components in situ; don't import from it. Its vendored
shadcn primitives under `src/components/ui/` are showcase-local and
pre-date the kit's own components — not a pattern to copy into apps.
