---
name: mey-recreate
description: Recreate the look of an existing website's UI with Mey components — capture and measure the reference, decompose it into tokens/layout/components, map to the kit, then iterate with side-by-side screenshot diffs. Use when asked to mimic, recreate, or match a named site's visual design.
metadata:
  opencode/autoinvoke: false
---

# Recreate a reference look with Mey components

Purpose: prove (and improve) that the kit can produce genuinely
good-looking UI by rebuilding a universally admired site's *look* with
our components. Look, layout, and tokens may be copied one-to-one;
copy, brand names, assets, and code must be original. The recreation is
a temporary loop-test app unless the owner keeps it.

## Procedure

1. **Capture the reference.** Browse the site; screenshot desktop and
   narrow. Measure with computed styles via eval: canvas/surface colors,
   hairline colors/weights, font families/sizes/weights/case, section
   rhythm (padding/max-width), radii, shadows (usually none), accent
   placement and rationing. If the site walls automation (login/subscription),
   fall back to published token analyses and fetched page structure —
   and record that limitation in the report; never guess silently.
2. **Decompose before coding.** Write the token table (colors by role,
   type scale with weights, spacing rhythm, radii, border weights) and
   the component inventory (nav, hero, console mock, tables, cards…).
   Note what the look *refuses* to do (no shadows, no gradients,
   weight ceiling) — restraint is usually the design.
3. **Map to the kit.** For each inventoried piece: existing component?
   (`mey_components` + `mey_component` props — trust the extracted
   contract, not memory), pack voice needed, or genuinely missing?
   Missing-and-reusable pieces become new kit components via
   `mey-new-component` (scaffold now emits the current architecture:
   server-safe, slot CSS, `data-mey-*` root — no element prop).
   Missing-and-specific pieces stay app-local.
4. **Theme the substrate.** If the reference palette/type isn't a pack
   yet, run the `mey-theme-design` loop (draft → `mey_pack_check` →
   preview matrix screenshots → iterate). Reference token tables map
   almost mechanically onto L2 names.
5. **Build in a temporary app** (`new-app.mjs` + the reference theme),
   original copy and fictional data throughout.
6. **Diff rounds (the core of the skill).** Each round: screenshot ours
   and the reference at the same viewport; diff checklist — canvas
   color, type size/weight/case, line-height, section padding,
   hairline weight/color, accent count and placement, caption/label
   placement, hover states. Log fidelity defects with measured values
   (reference vs ours), fix kit-side where the kit is the cause
   (scoped commits), app-side where the app is. Use the browser's
   screenshot-diff tool where helpful, but judged diffs beat pixel diffs.
7. **Stop honestly.** Owner sets the round count (default 10; more when
   instructed). Stop when the checklist is clean or the budget ends —
   report remaining known deltas either way, including fidelity
   ceilings (unavailable fonts, walled reference, asset-less areas
   where photography carries the original design).
8. **Keep or delete, explicitly.** Kit components/packs/fixes stay.
   The recreation app is deleted unless the owner directs keeping it
   running (then: commit it, leave its server stopped-or-running as
   directed, and keep hunting gaps against the reference).

## Anti-slop checks (every round)

- Squint test: thumbnail the screenshot — does it read as the
  reference's *species* of page (catalogue, console, poster, editorial)
  or as generic SaaS? If generic, the layout template is wrong, not
  the colors.
- Accent rationing: count chromatic elements; references that ration
  (one accent) must stay rationed.
- Type: weight ceiling and case discipline are the look — bolding
  "for hierarchy" is the fastest way to drift generic.
- Backgrounds: if the reference uses photography/objects as the rich
  element, our CSS/SVG stand-ins must be honest diagrams, not gradient
  blobs pretending to be content.
