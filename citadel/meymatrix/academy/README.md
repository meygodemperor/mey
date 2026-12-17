# @meymatrix/academy

The MeyMatrix guidance library engine: pure TypeScript, zero React, zero
data access, and no gating anywhere — matching only ever selects guidance
to show.

- `types.ts` — `Guide` (namespaced id, minutes, kind guide | reference, body
  blocks, surfaces, tags, clauseRefs, version), `GuideContext`, `Dossier`.
- `match.ts` — `matchGuides` (surface match, ranked by tag overlap then
  original order, default limit 3; guides with empty surfaces never match)
  and `assembleDossier` (explainer guides, their ids, and the sorted
  deduped union of their clause references).

Guide registries are app-owned content, versioned in git; this package is
the matching and assembly contract those registries plug into.

Tests: `node --test src/*.test.ts` (surface match, tag ranking, limits,
empty-surfaces exclusion, dossier clause union). Typecheck: `tsc --noEmit`.
