---
name: mey-theme-design
description: Design and implement a new @meymatrix/ui theme pack end-to-end — from a brief (app + identity + vibe) to a complete validated CSS token sheet. Use when a new element/app needs its own look before it can be bound.
metadata:
  opencode/autoinvoke: false
---

# Design + implement a theme

Canonical case: *MeyHero wants to use `water`, which has never had a real
theme. Before the app binds it, design a water-identity theme for it.*
Worked example: `references/theme-walkthrough.md`.

## Procedure

1. **Read the brief.** Which app, which identity (element), what references?
   Pull live facts: `mey_themes` (existing packs to crib structure from),
   `mey_tokens` (the full L2 schema). Never invent token names.
2. **Name it.** A voice-word id that collides with no element or brand
   (`porcelain`, `brutal`, `paper`, `signal`, `way` are taken). Namespace
   with `voice:` only if a brand name must appear.
3. **Make the design choices** — walk `references/design-checklist.md`.
   Every choice maps to named L2 tokens; nothing is a bare hex in a
   component. Decide: identity seed opt-in
   (`--mey-accent: var(--mey-element-accent)`) or override accent; modes the
   app will actually render; typography; shape; line/shadow style; density.
4. **Draft** with `mey_theme_draft` — every required token filled, unknown
   tokens impossible by construction. Modes get matching blocks with
   `color-scheme`.
5. **Component voice without forks.** Canonical components already follow
   L2, so the theme is live everywhere with zero component code. A
   per-component exception = token slots under
   `[data-mey-theme="<id>"] [data-mey-<part>]`. A structural flourish =
   `data-part` hook styled in *app* CSS. A behavior change = allowlisted
   skin (max 5 repo-wide, last resort).
6. **Write it** with `mey_new_theme` (approval), add the manifest `themes`
   entry (`identity`, `modes`, `extends: "base"`, css path), then
   `pnpm --filter @meymatrix/ui gen`.
7. **Validate:** `mey_validate` on the pack (completeness after extends,
   declared modes match blocks, WCAG AA for text/bg, accent-ink/accent,
   text-muted/surface), plus `gen:check` and typecheck.
8. **Wire the app:** `<MeyShell theme="<id>">` (identity comes from theme
   metadata — no element prop), `@import "@meymatrix/ui/themes/<id>"` in
   globals.css, app extras stay in app CSS. Add the pack to the explorer
   gallery for human review.
