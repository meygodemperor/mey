# Walkthrough — MeyHero adopts water

Brief: MeyHero has never used the `water` element. Before the app binds it,
design a dedicated theme. (Illustrative values; run the procedure for real.)

1. **Facts:** `mey_themes` shows no water pack; `mey_tokens` gives the L2
   schema. Identity seed for water is `#0066ff` (`elements.ts`).
2. **Name:** `tide` (voice word, no collision). Identity `water`, modes
   `["light", "dark"]` (MeyHero renders both).
3. **Choices:** deep-sea ink text on pale foam; accent opts into the
   identity seed (`--mey-accent: var(--mey-element-accent)`); sharp-ish
   radius `0.375rem`; Oswald headings (app already loads it); calm density.
4. **Draft:** `mey_theme_draft {id:"tide", identity:"water", modes:["light","dark"], accent:"#0066ff", ...}` → complete token sheet, light block canonical + dark block.
5. **Voice:** canonical button/card already follow L2 — zero forks needed.
   MeyHero's signature card flare = `data-part="flare"` hook in app CSS.
6. **Write + register:** `mey_new_theme` → `src/themes/tide/theme.css`;
   manifest entry `{identity:"water", modes:["light","dark"], extends:"base"}`;
   `pnpm gen`.
7. **Validate:** `mey_validate` — completeness, mode blocks, AA pairs.
8. **Wire:** MeyHero shell `<MeyShell theme="tide">`, globals `@import
   "@meymatrix/ui/themes/tide"`, gallery entry for review.
