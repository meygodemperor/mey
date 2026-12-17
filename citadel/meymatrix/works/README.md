# @meymatrix/works

The MeyMatrix opportunities system — the general shape of "someone needs
help / someone offers a task, people answer it": pure TypeScript, zero React,
zero data access.

- `types.ts` — `Opportunity` (kind help-request | task | concern, status flow,
  urgency, needed-by, Agency and source-matter links), `Responder`.
- `transitions.ts` — `STATUS_FLOW` (open -> claimed -> in_progress -> done,
  closed as the exit from any live state, claimed -> open release),
  `canTransition`, `nextStatuses`, `isActionable`.

Apps own the tables via `@meymatrix/supabase`; this package carries only the
types and the transition rules every Call-style board shares.

Tests: `node --test src/*.test.ts` (flow completeness — every status reaches
done/closed legally — illegal-jump rejection, the actionable set).
Typecheck: `tsc --noEmit`.
