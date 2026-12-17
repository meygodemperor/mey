---
name: mey-theme-design
description: Design and implement a new @meymatrix/ui theme pack iteratively — draft, score with mey_pack_check, screenshot the component matrix in both modes, and iterate voices until it actually looks right. Use when a new element/app needs its own look before it can be bound.
metadata:
  opencode/autoinvoke: false
---

# Design + implement a theme (iterative loop)

Canonical case: *MeyHero wants to use `water`, which has never had a real
theme. Before the app binds it, design a water-identity theme for it.*
Worked example: `references/theme-walkthrough.md`. Voice patterns:
`references/voice-cookbook.md`.

A pack is **not** done when it validates — it's done when it has been
looked at, in both modes, across the component matrix. One-pass drafting
ships packs that silently render generic tokens (rounds 1–6 evidence).

## Browse discipline — load FIRST, before any screenshot

**Mandate (round 15):** before the first browse/screenshot call in a theme
loop, load `mey-design-review`'s browse cheat-sheet (`.opencode/skills/
mey-design-review/SKILL.md`, "Browse recipes") and work from it. Pinned
rules from that sheet, restated because theme loops keep breaking them:

- **Capture discipline (reconciled Round 18):** path-less inline
  returns ONLY for single hero shots (≤3 per execute) — read the
  returned file path directly. Batch loops save to explicit paths and
  return paths only (they feed contact sheets); never `cp`
  screenshots around afterwards. (If a path is ever passed, it must be
  relative — never absolute.)
- **Screenshot paths are relative + private, always:** saved captures
  live under a relative private working dir (e.g. `tmp/...` inside the
  session workspace or the browser tool's own scratch root) — never
  absolute paths (no `/tmp/...`, no `/mey/...`) in reports or tool calls,
  never committed into the repo, never copied into app `public/` dirs.
  Report captures by relative path; an absolute path in a handoff breaks
  on any other machine.
- **New tab per origin** — `allowedOrigins` only applies when `navigate`
  opens the tab; reusing one tab across origins silently runs unreviewed.
- **After any mode/viewport click, CONFIRM the state via eval/snapshot
  BEFORE navigating or capturing.** Round 15 lost ~1.5m to dark "light"
  captures from click-then-navigate races: the screenshot raced the mode
  flip and faithfully recorded the wrong mode. Click → snapshot/eval
  assert (e.g. `data-mey-mode`, a computed token) → navigate/capture.
- **Anchor-scroll theme-check, don't re-navigate per section
  (Round 17).** Load the theme-check page once (`waitUntil: "load"` +
  `wait_for` the `[data-mey-theme]` selector, not a settle wait), then
  `scrollIntoView()` each `#<slug>` anchor on the already-loaded page.
  Batch section shots into a contact sheet
  (`node scripts/contact-sheet.mjs … --out sheet.png`, citadel root) —
  one read per page-set, path-less inline returns capped at ≤3 per
  execute, and probe overflow/theme via eval before shooting at all.
- **Notify-and-continue instead of blocking `handoff` mid-loop
  (Round 17).** Capture → `notify_phone` → keep working; `handoff`
  only at true stop points (logins/2FA). Two mid-work handoffs cost
  Round 17 26.9 min. Preflight any batch: one test shot + tab-liveness
  assert before the loop.

## The loop

1. **Read the brief — then gather Inspire.** Which app, which identity
   (element), what references? Pull live facts: `mey_themes`,
   `mey_tokens`, `mey_pack_check` on the nearest existing pack to crib
   its structure. Never invent token names. For the look itself, collect
   inspiration BEFORE drafting: URLs of sites whose colors/type/rhythm
   you want, plus PNG screenshots dropped into
   `meymatrix/dev/public/inspire/<pack-id>/` (they render in the
   theme-check Inspire panel). Open/fetch every reference and extract a
   token table from evidence (canvas/surface/line/text/accent, type
   stack + weights/case, radius, what the reference refuses to do) —
   never vibe-guess a palette.
2. **Name it.** A voice-word id that collides with no element or brand
   (`porcelain`, `brutal`, `paper`, `signal`, `way`, `geist` are taken).
3. **Make the design choices** — walk `references/design-checklist.md`.
   Decide canonical mode first (`modes[0]`), per-mode palettes
   (`light*`/`dark*` draft params), identity-seed accent or override,
   typography (pack families must be loaded by `@meymatrix/font/css` —
   `mey_pack_check` flags missing ones), radius/shape, density.
4. **Draft** with `mey_theme_draft` (per-mode params for the non-canonical
   block; contrast warnings come back with the draft — fix them now).
   Pass the references through (`inspire: { urls, images }`) so they land
   in the draft CSS header as provenance.
5. **Score it before writing:** after `mey_new_theme` (atomic: CSS +
   manifest entry + package export in one call), run
   `mey_pack_check <id>`:
   - completeness per mode (required tokens resolved after extends),
   - contrast pairs per mode (AA 4.5:1),
   - **voice coverage** per surface (button/card/dialog/controls/tabs/
     table/console/chat/nav) — every surface must be `voiced` or an
     explicit, conscious `default`,
   - fonts loaded, registration complete.
   Fix failures here, not after wiring.
6. **Voice pass** using `references/voice-cookbook.md`: canonical
   components follow L2 slots (button/card/table/controls/page-header),
   but the *look* lives in pack voice rules — token recolor alone reads
   generic. Voice each surface the app actually renders.
7. **Preview + iterate on the theme-check pages (the step that used to
   not exist):** add your pack's CSS import + a PACKS row to
   `meymatrix/dev/src/app/showcase/theme-check/page.tsx`, start the
   showcase (`pnpm dev:matrix`, port 3105), and screenshot
   `/showcase/theme-check?theme=<id>&mode=<mode>` — generic fixtures for
   EVERY kit component under your pack, with your Inspire references
   pinned at the top of the same page. Screenshot **both modes**,
   section by section (browse discipline above: path-less captures, new
   tab per origin, confirm the flipped mode via eval/snapshot before
   capturing; each fixture also has a `#<slug>` anchor on the page —
   scroll to it on the loaded page (`scrollIntoView` via eval) instead
   of re-navigating per section, with `waitUntil: "load"` +
   `wait_for` `[data-mey-theme]` on first load). Defect list: contrast at brightest crossing,
   unvoiced surfaces rendering generic, type/radius mismatches vs the
   brief. Adjust tokens/voices, re-check with `mey_pack_check`,
   re-screenshot. Two clean passes = done. (`/showcase/pack-preview`
   remains the all-packs-at-once comparison matrix.)
8. **Wire the app:** `<MeyShell theme="<id>">`, `@import
   "@meymatrix/ui/themes/<id>"` **and** `@import "@meymatrix/ui/themes/base"`
   in globals.css (doctor flags missing either). No `element=` for styling.
9. **Sign-off:** pack_check ok, both-mode matrix screenshots reviewed,
   `gen:check` + typecheck green, fonts loaded or fallback deliberate.
   **Light-mode-first gate:** for dual-mode packs the LIGHT captures are
   reviewed and pass BEFORE dark sign-off — a pack with only dark
   captures (or dark reviewed first) is not signed off, however clean
   dark looks. Light defects (dark nav bars, washed source tokens,
   low-contrast accents on paper) are the ones that ship silently.
   Any deployed visual change also bumps the service-worker `VERSION`
   (the app's `public/sw.js`) **in the same commit** — otherwise
   installed PWAs keep serving the cached old paint (Round 17).

## Dual registration — element + pack together (Gateway/Agency lessons)

A pack whose identity is an element registers in TWO places that must
agree, or the pack silently clamps to the element's modes (the MeyGateway
`way` bug: dual-mode pack, registered element dark-only → light never
painted; the MeyAgency `arcade`→`fire` bug: same shape, worked around
with app-local re-registration + `!important` CSS):

- **Manifest pack** (`themes.<id>.modes` in mey.manifest.mjs) — the pack
  contract.
- **Builtin element theme** (`builtin.ts`): for core elements an
  `ELEMENT_THEMES` entry; for wordmark-only elements the separate
  `WAY_THEME` export the registry resolves — modes + `tokensAlt` +
  `nav.backgroundLight` for dual-mode elements, token bags spread from
  the generated `PACK_LEGACY_TOKENS` (never hand-mirrored elsewhere;
  component modules like MeyWordmark register NOTHING).
- **Parity test** pinning builtin modes = registered modes = manifest
  modes (pattern: `ui/test/way-theme.test.ts`).
- **`mey_pack_check` parity gates** warn on any drift: manifest ≠
  builtin ≠ registered modes, dual-mode element missing
  `nav.backgroundLight`, declared `--mey-*` vars outside the L2 +
  component-slots allowlist. Covered mismatches (pack modes ⊄ element
  modes but generated bags cover every pack mode) warn — explicit
  `theme=` now wins at runtime via the `MeyModeProvider` `supported`
  override + pack bag in `themeVarsFor`, so shell paint is correct, but
  component-level self-scoping still resolves the ELEMENT bag: an app
  binding a dual-mode pack to a single-mode element may still need its
  app-local alias re-registration for those components. Document it in
  the app when kept; never paper over it with `!important` globals.

## Stage layers + starter drift (Round 18)

- **Stage layers go through MeyShell props, never app-globals
  `::before`.** `backgroundLayers={["halftone"]}` /
  `backgroundFxExclude={["caption"]}` on `<MeyShell>` (or
  `layers`/`fxExclude` on `<MeyBackground>`) — hand-rolled dot fields
  in globals.css are the legacy pattern the kit layer replaced.
  Effects opt out by name (`caption`, `rays`, …); verify via the
  cookbook probes in `references/voice-cookbook.md`.
- **Starter-drift checklist for EXISTING apps** (the template has
  these; older apps drifted): `viewportFit: "cover"` in the metadata
  viewport export; `interactiveWidget: "resizes-content"` beside it;
  an explicit `html, body { background: var(--background) }` ground
  so iOS tint sampling and overscroll resolve against the pack, not
  white. The shell backing plate itself is opt-in
  (`iosBacking`, default off) — the three lines above are the
  always-on part of the contract.

## Cascade law (learned the hard way, Rounds 7-8)

Layered sheets (button/card/editor family, `mey-tabs.css`) accept pack
direct-property voices — `@layer mey.theme` wins. **controls.css is
deliberately unlayered** (MeyAvatar pipeline NOTE at its head):
direct-property voices against `.mey-input/.mey-label/.mey-switch/
.mey-tag…` silently lose. For those surfaces voice via slot vars
(`--mey-control-*`, inherited or `cssVars` at the call site) or write
the voice rule **unlayered after the layer block** (porcelain
precedent). `mey_pack_check` warns on direct overrides in that set —
the warning is heuristic; `--mey-label` font props are the known
false-positive family (labels take fonts from `--mey-font-label`).

## Honest scope notes (learned the hard way)

- Token completeness ≠ look. A pack can pass every token check and
  still render like the generic element — voices are the look.
- Screenshot **light mode first** when the pack is dual-mode: dark-mode
  defects announce themselves; light-mode defects (dark nav bars,
  washed source tokens, amber-on-cream contrast) hide until checked.
  Round 8 found its light-mode nav bug only because light was checked.
- `mey_validate` checks tokens/registration/imports; it does not look
  at pixels. `mey_pack_check` scores the pack; only screenshots judge it.
- Element nav voices (bar background/font) live in `builtin.ts` element
  entries, not pack CSS — a pack alone cannot re-voice MeyNav's bar.
- Axial nav is eyes only (owner law): theming voices `MeyAxialNav`'s
  bar, font, and centre tag plate only. Account/sign-out and mode
  switchers are never nav-row content in any pack — they live in
  page/footer/settings surfaces (see `mey-new-app` §3, "Eyes-only
  law"); `MeyAxialNav` has no end-of-row slot at all. (The ordinary
  text nav `MeyNav` keeps its CTA `rightSlot` — unaffected.)
- New element + pack together: follow `meymatrix/ui/docs/ELEMENT-CREATION.md`
  and prefer the generated token bag (`PACK_LEGACY_TOKENS`) over a
  hand-mirrored one.
- `mey_theme_draft` returns token blocks only — voices are hand-copied
  from a neighbour pack (lantern/study); always `JSON.stringify` MCP
  returns before inspecting. (Round 18: drafts honour requested
  `modes[0]` as canonical — crib drafts swap the token blocks to make
  it so and hard-error when the crib has no such block; the returned
  `canonicalMode` + 10-pair `contrast` table still deserve a glance
  before trusting light values.)

## Round 11 additions

- After `mey_new_theme`, register in one step:
  `node scripts/new-theme.mjs <id> --identity <element>` (manifest +
  package export + builtin entry + gen). Hand-editing those four
  places caused three sequential test failures in round 10.
- Draft crib clones now rename selectors + substitute per mode block
  and self-warn on contrast — still run pack_check before wiring.
- **Maname host-load recipe (Next 16.3.8):**
  `Maname({ subsets: ["latin"], weight: "400", variable: "--font-load-maname", display: "swap" })`
  from `next/font/google`, `maname.variable` on `<html>`, and
  `--mey-font-heading`/`--mey-font-hero: var(--font-load-maname), "Maname", Georgia, serif`
  in globals.css — `weight: "400"` is REQUIRED (Maname is single-weight;
  omitting it fails the build on Next 16.3.8). Canonical in-tree example:
  `meycitadel/src/app/layout.tsx` + `globals.css` (cloister pack).
