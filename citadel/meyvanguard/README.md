# MeyVanguard — the machine that gives power back

A liquid-democracy platform for the South African public: raise a concern
on the **Call** board and anyone can answer it — no vote required to help.
When something collective arises, it becomes a **Council** matter:
propose instantly, vote or delegate (to a hero, or to your own AI proxy
that abstains rather than guesses), with weight 1–100 by relevance.
A passed vote becomes a mandate with a named owner who executes it in
the open, and every decision lands hash-chained in the public archive.

**Build plan and founder decisions: [`PLAN.md`](./PLAN.md)** — phases,
mechanics, founder gates. This README describes what runs today.

## The seven seats

| Seat | Job |
|---|---|
| ☀ Hero (`/hero`) | The helpers: the roll and directory, ranks earned by verified acts, your own hero record |
| 🌍 Agency (`/agency`) | Local crews: find or found an Agency anywhere in SA (free-text place), ward service board |
| ☁ Council (`/council`, `/council/archive`) | Where voting happens — weighted liquid voting, delegations, AI proxies, mandates; the hash-chained decision archive (the open ledger) |
| 🕳 Sword (`/sword`) | Your own account: live weight explorer, delegations, AI proxy config, mandates, calls you're in, account/POPIA controls |
| 💧 Alliance (`/alliance`) | Agencies together: network directory, pooled campaigns, comms threads |
| 💨 Call (`/call`, `/call/[id]`) | Opportunities to help others — separate from voting, integrated (spawn a matter; execute a mandate) |
| 🔥 Academy (`/academy`) | Guidance: short guides + the lexicon, embedded in context where you vote/act. No gating |

Browsing is public; acting needs a seat (register accepts the constitution
core, captures birth year + place). `/constitution` keeps the full founding
text with a status banner + the ratified core the platform runs on;
`/roadmap` sequences platform-first. The Avatar seat is **symbolic** in
this app — no veto, no solo amendment, no fund powers; app-admin is a
separate logged office.

## Mechanics that are real

- **Weighted voting** — `@meymatrix/gov` (`WEIGHT_POLICY_V1`): base 50
  (youth = age), stake ×1.2/×1.5 (Agency member / linked helper),
  competence by verified acts, national compression toward equality,
  Party Realm equal. Per-vote factor snapshots; the Sword shows your
  breakdown live. Delegation is transitive and revocable; cycles record
  weight as unused. Quorum/thresholds per matter type
  (`THRESHOLD_TABLE_V1`).
- **Personal AI proxy** — rule-based: votes only from positions you
  recorded per topic, with a stored rationale; abstains otherwise.
  Learning suggestions from your manual votes apply only on your approval.
- **Finalize** — closing a matter evaluates proxies, resolves the
  delegation graph, and writes a hash-chained `ArchivalSnapshot` to
  `meyvanguard_decisions` (scope chains), then issues the mandate.
- **Call ⇄ Council** — opportunities (`meyvanguard_opportunities`) are
  their own system: respond, update, complete with no vote; spawn a
  linked matter when something collective arises; passed matters spawn
  execution opportunities. Responding earns stake on the linked vote.
- **Archive export** — `GET /api/archive?format=json|csv` (via
  `@meymatrix/ledger`).
- **Academy** — `@meymatrix/academy` guides from `src/lib/academy-content.ts`,
  progress in `meyvanguard_academy_progress`, context cards embedded in
  the Council. The lexicon (`src/lib/lexicon.ts`) standardises the words.

## Kit systems built for this app (consumed like any app)

`@meymatrix/gov` (voting engine), `@meymatrix/ledger` (open-record
primitives), `@meymatrix/works` (opportunities), `@meymatrix/academy`
(guidance) — pure engines with unit tests, plus presentational areas in
`@meymatrix/ui` (`/gov`, `/ledger`, `/works`, `/academy` subpaths).

## Data

One shared Supabase project, `meyvanguard_*` tables. v2 schema:
`supabase/migrations/20261217230000_meyvanguard_v2_platform.sql` (columns,
opportunities system, RLS) + `20261217230100_meyvanguard_v2_seeds.sql`
(founding seeds; applied via MCP as `meyvanguard_v2_platform_columns`,
`meyvanguard_v2_platform_call`, `meyvanguard_v2_seeds`). Legacy boards
(squads, modules/quiz/certificates, SQL tally RPC) remain in the DB but
are no longer the UI path. Mutations go through route handlers
(`/api/council`, `/api/opportunities`, `/api/proxy`, `/api/account`,
`/api/alliance`, `/api/academy`, `/api/archive`, …) with RLS scoping
every write to its owner.

## Demo seats

`nomsa@meyvanguard.demo` (also app-admin; seeded personal proxy enabled)
and `sipho@meyvanguard.demo` (delegated to Nomsa), shared demo password
`vanguard-hero-66` (one-tap on `/login`; an Ayanda demo button also
exists). Re-seed/relink with `node scripts/seed-auth.mjs` (needs
`SUPABASE_SERVICE_ROLE_KEY` in `meyvanguard/.env.local`).

## Develop / verify / deploy

```sh
node scripts/dev.mjs start vanguard   # port 3125 (Node 24)
pnpm --filter @meyvanguard/app typecheck
pnpm --filter @meymatrix/gov test     # + ledger/works/academy
node scripts/check-routes.mjs
pnpm deploy:mey vanguard              # founder-gated; clean tree required
```

Deploys to **meyvanguard.meyempire.com** via `scripts/projects.tsv`.
Not yet deployed at this commit — deploy is a founder gate (PLAN §13).
