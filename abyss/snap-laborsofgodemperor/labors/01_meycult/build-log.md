# MeyCult — Build Log

## 2026-07-04 — Merch launch assets

**What:** Designed and generated full print-on-demand merchandise suite for MeyCult

**Assets produced (43 files total in `merch/`):**
- 24 working source SVGs (sigil variants, wordmark lockups, statement prints, microcopy, stickers)
- 23 print-ready 300dpi transparent PNGs (chest sigils, back prints, spine/leg, mug wrap, cap sigil, stickers, brand logo)

**Phrase direction locked:**
- Monomyth 6-beat capsule collection concept
- Launch: WELCOME TO THE CULT (hoodie flagship), FORESIGHT BECOMES FORTUNE (flagship tee), ASCENDED (tee), FORESEE·WAGER·ASCEND (spine/leg)
- Microcopy: NOT FINANCIAL ADVICE, NO PURCHASE NECESSARY, THIS IS NOT A CULT\*, CLTINF·CLTFTE ticker

**Docs:** plan.md, runbook.md (Fourthwall 20-min setup), store-copy.md, pricing.md, mockup-specs.md, phrases.md

**Next:** User creates Fourthwall account + uploads assets using runbook

## 2026-07-04 — Merch font & banner fixes

**Fixed:** All text SVGs rewritten to use inline `font-family="Chakra Petch, sans-serif"` — removed broken `@import(url)` that caused Inkscape to fall back to Arimo. Affected: banner, wordmark lockups, all back prints, spine/leg, mug wrap.

**Fixed:** YouTube banner sigil positioning — was `translate(1280,380) scale(6)` (corner anchor, 6× overscale). Now `translate(1155, 320) scale(1.25)` (center-anchored, proportional). + Banner tagline restyled to match navbar: Space Grotesk, muted, tracked.

**Re-rendered:** All 12 affected PNGs with correct fonts. Banner: 2560×1440 PNG (101K) + JPEG (91K).

**2026-07-04 — YouTube banner final fixes**
- "Mey" (white) + "Cult" (jade) now properly spaced as a single word (1px gap, down from 56px)
- "WELCOME TO THE CULT" tagline padded 30px below MeyCult (muted #77927f, solid hex not rgba())
- Whole composition centered on canvas (1279 vs 1280 — 1px off perfect)
- Sigil positioned left of text block, left-justified text
- All text uses inline font-family (Chakra Petch) — no @import, no rgba()
- Final: PNG 92K + JPG 85K at 2560×1440
- Mey/Cult spacing: 16px gap (was 1px — now readable as one word with breathing room)
- Tagline letter-spacing: doubled gaps between chars, tripled between words
- Final: PNG 92K + JPG 86K

**2026-07-04 — Mug face design final**
- mug-face-design.png (1024×1024, transparent bg)
- Colors: sigil=#22e06a, eye=#ffffff, pupil=#030d07, Mey=#ffffff, Cult=#22e06a, tagline=#88948C
- Mey → Cult gap: 8px (~2× letter tracking, consistent)
- Tagline: solid #88948C (neutral gray, no transparency)
