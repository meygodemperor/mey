# Adding a new Mey element — the checklist

Written from loop-test round 1 (creating `comet` from scratch took ~2
minutes, compiler-guided, across six files). A **core** element has full
geometry (eye surround, glyph, theme slot); a **wordmark-only** element
(like `way`) needs only step 1.

## Core element checklist

1. **`src/elements.ts`** — add the id to `MeyCoreElement` and an
   `ELEMENTS` entry `{ id, label, accent }` (accent is hand-authored hex,
   surveyed from the artwork).
2. **`src/emblems/<id>.ts`** — hand-author (existing files are generated
   from `assets/uni`; no artwork source exists for a brand-new element,
   so write the file by hand, mirroring a neighbour):
   - `SHAPE_D`: surround path in shared-frame coordinates (origin-centred,
     eye spans x −111…111, y −59…59; shapes range roughly ±160).
     The eye is drawn on top — design what peeks out around it.
     Winding matters: an inner counter-shape (hole) must reverse
     winding or the fill-rule must be evenodd — same-direction inner
     shapes fill solid (round 9 ember octagon, found via screenshot).
   - `VIEW_BOX`: reuse `"air"`'s frame string exactly so the eye renders
     at the shared size (`EMBLEM_EYE_WIDTH = 222`).
   - `TIGHT_VIEW_BOX`: bounding box of shape+eye for hero/crop use.
   - **Arc guardrail (round 13, learned the expensive way):** circle
     arcs must use **absolute** endpoints, and the endpoint distance
     must equal the **diameter**. Relative endpoints (`a r r …`) whose
     distance is not the diameter make the renderer auto-scale the radii
     into an off-centre disc — that cost ~5 minutes and six
     owner-rejected iterations. Correct circle path (origin-centred,
     radius 126 — the `coin` surround):
     `M -126 0 A 126 126 0 1 0 126 0 A 126 126 0 1 0 -126 0 Z`
     Generate circles and rings with **`scripts/emblem-shapes.mjs`**
     (`circlePath(r, sweep)`, `ringPath(rOuter, rInner)`, or the CLI
     `node scripts/emblem-shapes.mjs circle 126`) instead of hand-writing
     arcs in heredocs. `test/emblems.test.ts` enforces the geometry:
     arc/line commands present and every coordinate inside VIEW_BOX.
   Then register in **`src/emblems/index.ts`** (import + `EMBLEMS` record).
3. **`src/glyphs/paths.ts`** — `GLYPHS` record entry: stroke path in the
   1000-unit em square (baseline y=800, cap y=200). An empty string means
   "not yet drawn" (see `style`).
4. **`src/brand/builtin.ts`** — `ELEMENT_THEMES` record entry. Quick path:
   `generic("<id>", "<Label>", "<accent>", "<primaryForeground>")`.
   A voiced element should NOT hand-author its bag: once its pack exists,
   run `pnpm gen` and spread the generated bag —
   `...themedTokens(...).dark, ...PACK_LEGACY_TOKENS.<pack>.canonical`
   (see `style`/`lightning` entries; hand bags remain only for
   sun/fire whose packs predate generation and are pixel-pinned).
5. **`src/brand/fonts.ts`** — `ELEMENT_FONTS` entry (`<id>: GENERIC_FONTS`
   if undecided). Round 12: this step was missing here and cost a grep
   hunt; `getElementFonts` silently falls back, so nothing errors.
6. **`src/gateway/elements.ts`** — seat the element in `GATEWAY_LAYOUT`
   or list it in `GATEWAY_SEATLESS` (explicitly seatless, like `style`).
7. **Test pins** — counts/lists to update in the same commit:
   `test/elements.test.ts` (length + expected ids), `test/brand.test.ts`
   (registered count), `test/gateway.test.ts` (seatless), and
   `test/glyph.test.tsx` (drawn list, if you draw the glyph).

Then: `pnpm --filter @meymatrix/ui typecheck && pnpm --filter @meymatrix/ui test`.
The compiler enforces steps 2–4 record completeness; the tests enforce
1/6/7. If a step surprises you, that is a kit friction worth logging in
the round report.

Shortcuts: `scripts/new-element.mjs <id> --label <Label> --accent <#hex>`
does steps 1, 3 (glyph), 4 (generic entry), 5, 6, 7 in one pass — you
design the geometry and voicing. `scripts/new-theme.mjs <id> --identity
<element>` registers a pack (manifest, export, builtin entry replacing
any `generic()` line, theme-check import) and regenerates. Both are
idempotent; run them instead of hand-editing records.
