# Voice cookbook — how packs voice each surface

Selectors and slots, extracted from the shipped packs (porcelain, brutal,
paper, signal, way, geist, neutral). Copy the *structure*, invent your
own values. A surface with no pack rule renders its kit defaults — which
follow L2 tokens, so it recolors but keeps the generic voice.

| Surface | Selector / hook | Slots |
|---|---|---|
| Button | `[data-mey-button]`, `[data-variant="…"]`, `[data-size="…"]` | `--mey-button-bg/-ink/-hover-bg/-line/-radius/-tracking` (mey-button.css) |
| Card | `[data-mey-card]`, `[data-interactive="true"]`, `[data-flow="true"]` | `--mey-card-bg/-ink/-line/-line-hover/-radius/-pad/-shadow`, flow: `--mey-card-flow-a/-b` |
| Dialog | `[data-mey-dialog]` | (pack sets background/border/shadow directly) |
| Controls | `.mey-input`, `.mey-textarea`, `.mey-select__control` | `--mey-control-bg/-ink/-line/-ph/-ring/-radius` |
| Switch | `.mey-switch` | `--mey-switch-on/-thumb/-thumb-on`, `--mey-control-line/-ring` |
| Tabs | `.mey-tabs__list`, `.mey-tabs__trigger` | `--mey-tabs-bg/-line/-ink/-ink-hover/-active` |
| Tag | `.mey-tag--default/-secondary/-outline` | `--mey-tag-ink/-line/-bg/-sec-bg/-sec-ink/-line-outline/-outline-ink` |
| Label | `.mey-label` | `--mey-control-ink` |
| Table | `.mey-table` (MeyTable) | `--mey-table-bg/-ink/-line/-line-strong/-head-bg/-head-ink/-row-hover/-radius` |
| Console | `.mey-console` rows/badges | severity via `--mey-danger/-warning/-info` |
| Chat | `.mey-chat-bubble--user/--assistant`, `[data-mey-chat]` | `--mey-chat-*` (chat.css) |
| Nav | `[data-mey-nav]` | bar voice lives in the *element* entry (`nav.background/font` in builtin.ts), not pack CSS — packs influence it only via tokens |
| RailNav | `.mey-railnav` | `--mey-railnav-w/-bg/-ink/-line/-active-bg/-active-ink` |
| DockNav | `.mey-docknav` | `--mey-dock-bg/-ink/-line/-active-bg/-active-ink/-radius` |
| PageHeader | `.mey-page-header` | `--mey-pageheader-title-size/-gap` |
| Background stages | `.mey-stage__layer--*` | `--mey-stage-ray`, `--mey-stage-confetti-a/b/c`, `--mey-stage-aurora-a/b/c/-opacity`, `--mey-stage-grid/-contour/-wave/-bloom-a/-bloom-b`, `--mey-stage-grain-opacity` |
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
  invented tokens.
