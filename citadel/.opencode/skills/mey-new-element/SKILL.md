---
name: mey-new-element
description: Add a new core element (identity/eye geometry) to @meymatrix/ui — emblem, glyph, gateway seating, test pins. Use when asked to create a new element/eye/brand identity.
metadata:
  opencode/autoinvoke: false
---

# New core element

Canonical checklist: `meymatrix/ui/docs/ELEMENT-CREATION.md` (read it —
it is the contract). Fast path:

1. **Context first:** `mey_context { task: "element" }` returns the
   checklist + a neighbour emblem + the delta builtin excerpt in one
   call. Canonical worked example: delta landed in git commit `f0717d2`
   (`git show f0717d2:meymatrix/ui/src/emblems/delta.ts` etc.) — copy
   its shape across the six registration points.
2. **Design the surround** in shared-frame coordinates (eye spans
   x −111…111, y −59…59). Reuse air's `VIEW_BOX` string exactly so the
   eye renders at shared size. Hand-write `src/emblems/<id>.ts`
   (single string literal — no concatenation, TS `as const` needs it),
   register in `src/emblems/index.ts`.
3. **Glyph:** stroke path in the 1000-em square (baseline y=800, cap
   y=200) in `src/glyphs/paths.ts`. Empty string = undrawn (allowed,
   but then it stays out of friezes — draw it if you can).
4. **Theme pairing:** an element without a pack gets
   `generic("<id>", "<Label>", "<accent>", "<ink>")` in builtin.ts as a
   placeholder ONLY. The real entry (once its pack exists) spreads the
   generated bag — see skill `mey-theme-design` step 5. Never
   hand-mirror a token bag.
5. **Seatless by default** for new brands (gateway mandala seats are a
   curated set): add to `GATEWAY_SEATLESS` in `src/gateway/elements.ts`.
6. **Test pins:** elements count, brand count, gateway seatless list,
   glyph drawn list — the compiler/tests name them; fix in the same
   commit. Run `gen` + typecheck + ui tests before calling it done.

Fast path (round 11): `node scripts/new-element.mjs <id> --label <Label>
--accent <#hex> [--glyph "<path>"]` performs all registrations + test
pins (skeleton geometry included). Run it first, then design the real
surround; the manual checklist below remains the contract it encodes.
