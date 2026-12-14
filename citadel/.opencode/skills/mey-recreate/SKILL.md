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
   and the reference at the same viewport — *literal* same-viewport
   pairs (same width, same scroll position, re-shoot the original
   fresh every round, never diff against a stale capture from an
   earlier session); side-by-side composites preferred (reference
   left, ours right, one image) so deltas are eyeballed in one look.
   Diff checklist — canvas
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

## Delegation pattern (when a sub-agent builds it)

Give the builder a **user-style brief** (what they want, how it should
feel — no protocol scaffolding; ground rules are implicit in the
workspace) and require self-iteration: it screenshots every page,
fixes what it sees, and only hands back when verified visually.
Dev servers: check `node scripts/dev.mjs status` before starting
(tracked concurrent servers are allowed on Node 24 — `dev.mjs start`
refuses only duplicates), stop helper/showcase servers you started
first, and NEVER auto-restart a server the coordinator shut down. After handoff the coordinator
reviews (skill `mey-design-review`) — it does not iterate fixes itself.

## Screenshot artifacts vs real defects

| Symptom | Artifact or bug? |
|---|---|
| Black frames mid-scroll | Occluded/background tab not repainting — focus the tab, retake viewport shot; confirm via DOM probe (computed styles) before calling it a bug |
| Fixed nav duplicated mid-page | Full-page stitching — capture viewport-by-viewport on scroll |
| Tab/nav highlight lags content | Capture taken during navigation — wait for a content string first |
| Eye blink mid-capture, transient overlays | Retake; don't chase |
| Dev badge ("N") in frame | Template sets `devIndicators: false`; if present you're on a stale template |

Capture at desktop width AND one 390px mobile pass in round 1 (not
round 3 — layout truncation found late is the expensive kind).

## Data single-source rule

All copy numbers (counts, percents, totals) are derived from the one
data module at render — never re-typed in prose. Screenshot rounds
catch drift (5/7 vs 6/7 lit stations) only after it ships.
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

## Round 11 additions (from the MeyPrompt build trace)

- **Snapshot → act in ONE execute call.** Browse refs expire on any
  page change; splitting snapshot/click across calls failed twice
  in round 10. Chain navigate/snapshot/act/verify inside a single
  Code Mode script.
- **wait_for app-shaped text only** (fixture headings, pack labels,
  real content) — generic waits ("Mey") burned 60s timeouts.
  First-compile servers need patience budget, planned not polled.
- **390px overflow probe** (mobile round gate, replaces the deleted
  visual-check for this class): at 390px emulation per route, eval
  `document.documentElement.scrollWidth > innerWidth + 1` and list
  elements whose rect extends past the viewport. Any hit = defect
  (the R9 homepage-shift class, found by screenshot in R10).
- **Screenshot without a `path`** (round 12 lesson): the browse
  screenshot tool rejects paths outside its file roots
  (`/mey/abyss/...` and even `/tmp/opencode/...` both failed, costing
  two aborted scripts). Omit `path` — captures return inline as
  evidence. Only put PNGs on disk via the dev showcase's own capture
  routes or `screenshot` on an in-repo public path if ever supported.
- **Kill dev servers by pid only** (from `dev.mjs status` output) —
  pattern kills (`pkill -f`) match your own shell command string
  and have killed deploy shells mid-run.
- **Long-page recipe (clause/container pages): measure the containers
  BEFORE coding.** On a long reading/clause page the look lives in
  the clause containers, not the page chrome: eval computed styles
  for each clause/container block — background, border (width/color),
  border-radius, padding — plus any ceremonial furniture classes
  (tablet/frieze-style plates on the reference, e.g. a preamble
  tablet with a frieze band) BEFORE writing layout code. Guessing
  container chrome from screenshots alone produces near-miss plates
  that diff rounds then chase one pixel at a time (round 16 trace:
  MeyVanguard constitution clauses). Record the measured values in
  the token table (step 2) verbatim.
