# Design checklist — axis → tokens

Walk every axis; each maps to named L2 tokens (see `mey_tokens`).

| Axis | Tokens | Questions |
|---|---|---|
| Identity | `--mey-element-accent` | Which element? Water = `#0066ff`. Opt in or override `--mey-accent`? |
| Modes | (blocks) | Light, dark, or both? A mode the pack doesn't define must never render. |
| Palette | `--mey-bg`, `--mey-surface`, `--mey-surface-muted`, `--mey-overlay`, `--mey-line`, `--mey-line-strong`, `--mey-shadow` | Paper or ink ground? Recessed surfaces? |
| Ink | `--mey-text`, `--mey-text-muted`, `--mey-text-contrast` | All pairs must hit WCAG AA. |
| Brand | `--mey-accent`, `--mey-accent-ink`, `--mey-accent2` | Ink on accent at 4.5:1? Secondary tone for metals/glows? |
| Interaction | `--mey-highlight`, `--mey-highlight-ink`, `--mey-ring`, `--mey-danger` | Highlight ≠ accent. Ring visible on both modes? |
| Shape | `--mey-radius-*` | Sharp (0–0.25rem), soft (0.625rem), or round? |
| Type | `--mey-font-heading/body/label/logo/hero/mono` | Faces must be loaded by the app (`next/font` or `@meymatrix/font`). |
| Density | `--mey-space-*` | Only real if components space via these tokens. |
| Motion | `--mey-motion-*` | Durations only; `prefers-reduced-motion` clamps regardless of theme. |
| Layers | `--mey-z-*` | nav < overlay < toast. |

Component slots (`--mey-button-*`, `--mey-card-*`, …) are set only as
exceptions inside the pack, scoped `[data-mey-theme="<id>"] [data-mey-…]`.
