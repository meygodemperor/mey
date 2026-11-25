# GIMP — scaffold only, no web data

The site (`src/CookieFront.tsx`, `src/CookieBack.tsx`) is the master. GIMP work starts only after site copy/layout is locked.

## Base files (in `assets/gimp/`, do NOT edit)
- Front base: `meygod_festival_flyre_1.xcf` (+ `.png` ref copied here as `_ref_flyre_1_front.png`)
- Back base: `meygod_festival_flyre_2.xcf` (+ `.png` ref copied here as `_ref_flyre_2_back.png`)

## To create (in GIMP, when site is locked)
1. Open flyre_1, Save As `meygod_cookie_front.xcf` here. Swap hero text to `MeyGOD / COOKIE` (Mey Chakra Petch white, GOD+COOKIE Ruthless red), tagline `THE AWAKENING YOU CAN TASTE`, badges `66mg CBD • ~120g • BAKED SEALED`. Keep rain + glow. Export 1063×1417px @300dpi for 90×120mm label.
2. Open flyre_2, Save As `meygod_cookie_back.xcf` here. Keep tablet/dividers/fonts (Rajdhani/Chakra/Ruthless/Space Grotesk). Swap copy per `src/cookie.ts` + `packaging/front.md`. QR = placeholder only for now.

No `.xcf` files are committed yet — XCFs are large binaries; create them locally in GIMP, then decide if they live here or in `assets/gimp/`.
