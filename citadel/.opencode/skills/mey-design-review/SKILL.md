---
name: mey-design-review
description: Coordinator review of a sub-agent's finished design/app work — verify its claims, screenshot-review every page, check nav behavior, report defects without iterating fixes yourself. Use after a build sub-agent reports done.
metadata:
  opencode/autoinvoke: false
---

# Design review (coordinator pass)

Rule: the builder iterates; the coordinator **reviews and reports,
never iterates fixes**. Fixes go back out as a fresh brief or await the
owner's call.

## Verify claims independently (never trust the report's green lights)

1. Run it yourself: kit typecheck + tests, app typecheck, gen:check,
   check-routes, doctor (your app must pass), pack_check for any new
   pack (both modes ok).
2. Diff review for kit changes: read every kit file the builder touched.
   Small, principled diffs with tests = good; sprawling refactors,
   forked components, or changed public APIs = red flags to name.
3. Tree hygiene: builder's uncommitted work vs other sessions' WIP —
   never commit/stash/reset paths that aren't the builder's.

## Screenshot review (every page, both modes where dual-mode)

- Viewport captures only (full-page stitches duplicate fixed chrome).
- Focused tab; if pixels disagree with DOM probes, believe the DOM and
  retake (occluded tabs paint black).
- Check the artifact list: contrast at brightest crossing, generic
  unvoiced surfaces, typecase/radius drift, collided labels, status
  dots distinguishable, copy numbers consistent with data.
- One interaction per surface type (tab switch, form submit, vote).

## Browse recipes (round 13 + round 14 signature cheat-sheet)

Signatures first — wrong argument names fail silently or confusingly:

- `eval` takes `{ expression }` and returns `{ value }` — unwrap
  `.value` before asserting on it; the raw envelope string-matching
  nothing is the classic false-negative. Never `String()` a tool
  return (`"[object Object]"` destroys the evidence) — `JSON.stringify`
  it before inspecting/logging.
- `select` takes `{ values: [...] }`; `fill` takes `{ value }` (not
  `text`).
- `wait_for` needs a text/selector condition — a timeout-only call
  fails; always give it something to wait *for*.
- Open a NEW tab per origin: `allowedOrigins` only applies when
  `navigate` opens the tab, so a second origin in a reused tab silently
  runs unreviewed.
- Screenshot WITHOUT `path` and read the returned file path directly
  (the tool stores it; a `path` argument writes where nobody looks).
  Never `cp` screenshots around.
- Never regex snapshot JSON for refs — snapshots are huge and refs
  churn. Click by visible text via `eval` instead, e.g.:

  ```js
  // eval expression — clickByText helper
  (() => {
    const clickByText = (t) => {
      const el = [...document.querySelectorAll('a, button, [role="button"]')]
        .find((e) => (e.innerText ?? "").trim().toLowerCase().includes(t.toLowerCase()));
      if (!el) return "not found: " + t;
      el.click();
      return "clicked: " + el.innerText.trim();
    };
    return clickByText("Learn");
  })()
  ```

- `snapshot({ within: "body" })` scopes the snapshot so nav controls
  (often outside the app root / duplicated in header+footer) are
  actually visible; when a selector still matches duplicated
  header/footer controls, scope it or use `>> nth=0` — strict-mode
  selector errors on nav + dock twins are ambient, not defects.

## Nav checks (when the app uses MeyAxialNav/MeyNav)

- Every eye/link present, hrefs correct, labels page-named.
- Current page's eye enthroned center (axial) / active state (bar).
- Light mode: nav bar flips with mode (no dark bar on dawn).
- Mobile pass: dock/rail behavior at 390px.

## Report shape

1. Claims table: claimed vs your re-run result.
2. Screenshot defects: page, defect, measured value vs expected
   (reference), severity. Capture artifacts called out as such.
3. Kit fixes the builder made: verdict per fix (keep / needs work).
4. Recommended next brief (what a fixer agent should do), in plain
   user language — plus what to keep/delete/decide. Then stop:
   no fix iteration from the coordinator seat.

## Copy-register scan (round 11, from R9 slop verdict)

- Repeated-phrase scan: grep the app's copy sources for sentences
  repeated across pages (the R9 tell was one template phrase ×3
  pages). Concrete, specific copy passes; rhythmic filler fails.
- Numbers in copy must be derived from data (single-source), never
  typed twice (also in mey-recreate).
