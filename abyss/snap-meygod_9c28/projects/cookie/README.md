# MeyGOD COOKIE — packaging project

Physical product: sigil cookie in a silver Mylar stand-up ziplock with stick-on paper front/back labels.

## Context (from Gemini chat PDF)

Source: `~/Downloads/Cannabis White Biscuits Recipe and Infusion Guide.pdf` (12pp, `gemini.google.com/app/a831495af0efcf74`). Share link is login-walled; PDF is source of truth.

- **R3/cookie impossible at retail.** Base R7.04 + infusion R8.00 (10g flower @ R10/g) = R15.04. R3 needs catering bulk (15kg butter, 25kg flour/sugar) + CBD isolate @ R30-50/g. Bulk outlay R1500-2500 + R1000-1500 isolate, 800-1200 cookie yield.
- **Logo:** red Star of David + white eye + black pupil, cartoon/simple. Frosting + stencil was the headache.
- **Topper decision: molded chocolate medallion.** Edible icing print only fits 4x 110x128mm on A4 = R12.50-20/topper (rejected). 3D dough stamp = zero topping fallback. Chocolate route: print master plug with 1-2° draft, sand 200→1000 + seal, cast food-grade platinum silicone (Foodsil 20/40 R280-380/kg) or putty R250-450. Tooling R300-420, then R2.50-4.00/topper. Never pour chocolate on raw FDM.
- **Topper math:** 7600mm² × 2mm = 15.2cm³ × 1.3g/cm³ = **19.8g**. 1.5mm = 14.8g, 3mm = 29.6g. Candy melts R2.70, cooking slabs R3.38.
- **Packaging:** silver Mylar ziplock + paper stickers. Bags R2.70-3.50 (Pick-a-Pouch / In The Box / Brightpack, 50-100 packs). Front R0.80-1.50, back R0.50-1.00. Pack total R4-6. Full unit ~R18.92 retail, R17.92 at 50-run, **R13.44 with Wee's 50g @ R220 (R4.40/g)**.
- **R1000 from scratch:** 37 cookies (3×12.5). 50 cookies = R1048.87. Wee's 62.5 run = R1148.84.

## What we are doing now

Main output = **this site** (`projects/cookie/` Vite+React, imports `@meygod/core`). XCF is scaffold/copy only, no web data.

- Bag locked: **160×240mm** silver Mylar stand-up ziplock.
- Label locked: **90×120mm front + 90×120mm back** @300dpi (1063×1417px). Leaves silver border, clears zip + seal.
- Brand: `Mey` Chakra Petch white + `GOD` Ruthless Wreckin red + `COOKIE` Ruthless Wreckin red, second line (mirrors `FESTIVAL` godWord in `FestivalHero`).
- Front (= flyre_1 hero): Sigil top, MeyGOD / COOKIE, tagline `THE AWAKENING YOU CAN TASTE`, badges `66mg CBD • ~120g • BAKED SEALED`, footer `MeyGOD Festival Cookie — meygod.com`.
- Back (= flyre_2 tablet): `WHAT'S INSIDE` ledger (66mg, batch/baked/expiry 30d, cool-dry storage) + 2×2 (Ingredients / Allergens bold Wheat-Gluten-Egg-Dairy-Soy / How to enjoy / Warning: keep from kids+pets, consume responsibly) + `What is MeyGOD?` hype + QR placeholder.
- Flyre base: `assets/gimp/meygod_festival_flyre_1.xcf` (front), `..._2.xcf` (back). Code base: `landing/src/app/(site)/festival/FestivalClient.tsx` → `core/src/festival/blocks.tsx` + `canon.ts`. Print base: `tools/flyer/`.

## Layout

```
projects/cookie/
  README.md            # this file
  package.json         # @meygod/cookie-labels, vite+react, core workspace:*
  src/cookie.ts        # canon (single source of truth for copy)
  src/CookieFront.tsx  # FestivalHero pattern
  src/CookieBack.tsx   # FestivalPanel pattern
  blender/             # copied from assets/blender (source stays until rite commit)
  gimp/                # scaffold copies only (see gimp/README.md)
  packaging/           # suppliers.md, front.md, back.md
```

## Rites (pending)

Blender files were **copied**, not moved, to avoid dirtying the `assets` submodule before review. To complete the move: `git rm` the 4 files in `meygod/assets`, commit there, then commit `projects/cookie/` here + bump pointers per `AGENTS.md §VI`.
