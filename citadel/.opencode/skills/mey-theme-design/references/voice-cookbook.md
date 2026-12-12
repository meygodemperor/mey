# Voice cookbook — how packs voice each surface

Selectors and slots, extracted from the shipped packs (porcelain, brutal,
paper, signal, way, geist, neutral). Copy the *structure*, invent your
own values. A surface with no pack rule renders its kit defaults — which
follow L2 tokens, so it recolors but keeps the generic voice.

| Surface | Selector / hook | Slots |
|---|---|---|
| Button | `[data-mey-button]`, `[data-variant="…"]`, `[data-size="…"]` | `--mey-button-bg/-ink/-hover-bg/-line/-radius/-tracking` (mey-button.css) |
| Card | `[data-mey-card]`, `[data-interactive="true"]`, `[data-flow="true"]` | `--mey-card-bg/-ink/-line/-line-hover/-radius/-pad/-shadow/-shadow-hover` (hover defaults to rest), element voices add `--mey-card-shadow-rest/-hover` with literal defaults, flow: `--mey-card-flow-a/-b` |
| Dialog | `[data-mey-dialog]` | (pack sets background/border/shadow directly) |
| Controls | `.mey-input`, `.mey-textarea`, `.mey-select__control` | `--mey-control-bg/-ink/-line/-ph/-ring/-radius` |
| Switch | `.mey-switch` | `--mey-switch-on/-thumb/-thumb-on`, `--mey-control-line/-ring` |
| Tabs | `.mey-tabs__list`, `.mey-tabs__trigger` | `--mey-tabs-bg/-line/-ink/-ink-hover/-active/-active-bg/-active-line` (defaults on `.mey-tabs` root; unlayered sheet — voice via pack vars on an ancestor above the root or call-site `cssVars`) |
| Tag | `.mey-tag--default/-secondary/-outline` | `--mey-tag-ink/-line/-bg/-sec-bg/-sec-ink/-line-outline/-outline-ink` |
| Label | `.mey-label` | `--mey-control-ink` |
| Table | `.mey-table` (MeyTable) | `--mey-table-bg/-ink/-line/-line-strong/-head-bg/-head-ink/-row-hover/-radius` |
| Console | `.mey-console` rows/badges | severity via `--mey-danger/-warning/-info` |
| Chat | `.mey-chat-bubble--user/--assistant`, `[data-mey-chat]` | `--mey-chat-*` (chat.css) |
| Nav | `[data-mey-nav]`, axial bar `> nav` | bar surface slots `--mey-nav-bg` (gradient-capable) / `--mey-nav-line` / `--mey-nav-shadow` / `--mey-nav-plate-bg` / `--mey-nav-plate-ink` (pack-voiced, element `nav.background` fallback); font still from element entry |
| ActivityBar | `.mey-activitybar__item[data-active] .mey-activitybar__icon` | `--mey-activitybar-w/-bg/-ink/-ink-active/-active-bg/-badge-bg/-badge-ink` |
| StatusBar | `.mey-statusbar` | `--mey-statusbar-h/-bg/-ink/-hover-bg` |
| EditorTabs | `.mey-editortabs__tab[data-active]` | `--mey-editortabs-h/-bg/-active-bg/-ink/-ink-active/-line/-active-border` |
| SourceView | `.tok-key/-string/-literal/-comment/-plain/-type/-fn` | `--mey-source-key/-string/-literal/-comment/-plain/-type/-fn` (L2; base defaults) |
| Scrollbars | `::-webkit-scrollbar` on editor surfaces | pack-scoped 10px rules; MeyScrollbar comic bars only when mounted |
| RailNav | `.mey-railnav` | `--mey-railnav-w/-bg/-ink/-line/-active-bg/-active-ink` |
| DockNav | `.mey-docknav` | `--mey-dock-bg/-ink/-line/-active-bg/-active-ink/-radius` |
| PageHeader | `.mey-page-header` | `--mey-pageheader-title-size/-gap` |
| Background stages | `.mey-stage__layer--*` | `--mey-stage-ray`, `--mey-stage-confetti-a/b/c`, `--mey-stage-aurora-a/b/c/-opacity`, `--mey-stage-grid/-contour/-wave/-bloom-a/-bloom-b`, `--mey-stage-grain-opacity`, halftone (below) |
| Eye glow | `.mey-eye` | `--mey-eye-glow` (MeyEye `glow` prop sets it; pack-scope it on `.mey-eye` — no `!important` filter fights). Unset = none |
| Eye tag tilt | `.mey-eye-tag` | `--mey-eye-tag-tilt` (MeyEyeTag `rotate` prop sets it; MeyAxialNav `centerTagRotate` forwards to centre tag). Default 0deg |
| Tabs tilt | `.mey-tabs__trigger[data-state="active"]` | `--mey-tabs-active-tilt` on `.mey-tabs`. Default 0deg |
| Sun rays | `.mey-avatar-rays` | `--mey-avatar-rays-wedge: 7deg`, `--mey-avatar-rays-gap: 1.5deg`, `--mey-avatar-rays-fade: 70%` |
| Scrollbar | `::-webkit-scrollbar` (MeyScrollbar mounted) | `--mey-scrollbar-size: 18px` |
| Display gradient word | app utility class in pack (e.g. `.geist-gradient`, `.fiesta-kicker`) | pack-defined, app-opt-in |

## Exemplar voices (read the pack, copy the shape)

- **porcelain** — comic press: ink borders, hard offset shadows, Oswald
  uppercase buttons, white cards. The reference implementation.
- **brutal** — flat tracked uppercase, heavy keylines.
- **paper** — ink keyline, 1px translates on hover, pill-free squares.
- **geist** — restraint: white primary button on black, hairlines only,
  no shadows on cards, gradient reserved for one display word.
- **signal** — dark terminal chrome, mono labels, hard shadows.

## Rules of thumb

- Voice what the app renders; a pack used only for buttons/cards need
  not voice chat — but `mey_pack_check` will list it `default`, so say
  so consciously in the round report.
- Structural flourishes (tilts, perforations, scallops) belong in app
  CSS or pack utility classes, never forks.
- Every pack voice rule that sets a custom property must use a name
  declared in kit CSS (slots above) or an L2 token — validators reject
  invented tokens. (Pack-namespaced `--<pack>-*` private vars are the
  exception: allowed, warned as non-portable.)

## Shadow pattern (Round 17/18)

Hard offset shadows are the comic voice; soft blurs are not. The
pattern packs voice through slots (`--mey-control-shadow`,
`--mey-control-shadow-focus`, `--mey-label-shadow`,
`--mey-card-shadow*`, tag shadows):

- **Resting shadow = ink.** `--mey-text` (or the pack's warm ink)
  hard offset, e.g. `4px 4px 0 var(--mey-text)`.
- **Hover / focus / active = accent.** The shadow (or the focus ring
  composed with it) turns accent so interaction reads orange:
  `box-shadow: <rest geometry> var(--mey-accent)` on hover, and
  `--mey-control-shadow-focus` composes rest + accent ring on focus.
- **Exception — black-on-dark takes accent at rest.** When the
  surface ground is the dark ink itself, an ink shadow vanishes;
  rest in accent instead and let hover/focus brighten or lift.
- **Exception — kicker/label on accent takes white or ink.** A label
  sitting on an accent plate (the flare ink pill inverted) shadows
  in the plate's ink or pure white, never accent-on-accent.

## Halftone pools (stage layer, off by default)

Request via `MeyShell backgroundLayers={["halftone"]}` (or
`MeyBackground layers`) and paint by setting
`--mey-stage-halftone-opacity` (unset = 0 = invisible, so requesting
the layer alone never changes an existing consumer). Pool sizes are
responsive `clamp(240px, Nvmin, <old fixed px>)` fallbacks — set
`--mey-stage-halftone-pool-{1..4}-size` to override. Centres are
`--mey-stage-halftone-pool-{1..4}-x/-y` percentages. DVD drift: set
`--mey-stage-halftone-drift-{1..4}-duration` (e.g. `2.5s`) per pool;
travel ranges are kit-keyframed, unset durations park pools at their
centres, and reduced-motion kills the drift. Never re-implement dot
fields as app-globals `::before` — that pattern is legacy (MeyAvatar
globals) and the kit layer exists to end it.

## Tuning by probe (computed-style reads, no guessing)

Read the computed value before and after a token change; the DOM
does not lie even when the screenshot raced. Browse `eval`
expressions (unwrap `.value`):

```js
// Card resting shadow — compare against the slot you set.
(() => getComputedStyle(document.querySelector("[data-mey-card]")).boxShadow)()

// Active tab tilt: matrix(a,b,c,d,tx,ty), sin(b) ≈ sin(angle).
// -2.5deg reads b ≈ -0.0436 (owner-verified on flare).
(() => getComputedStyle(document.querySelector('.mey-tabs__trigger[data-state="active"]')).transform)()

// Centre tag tilt (same matrix read on the axial centre tag).
(() => getComputedStyle(document.querySelector(".mey-axial-nav__center-tag")).transform)()

// Rays: resolved conic stops show the wedge/gap you actually got.
(() => getComputedStyle(document.querySelector(".mey-avatar-rays")).backgroundImage)()

// Halftone: opacity 0 = layer requested but not painted (check the var).
(() => {
  const el = document.querySelector(".mey-stage__layer--halftone");
  return el ? getComputedStyle(el).opacity : "no halftone layer";
})()

// Eye glow slot landed?
(() => getComputedStyle(document.querySelector(".mey-eye")).filter)()
```
