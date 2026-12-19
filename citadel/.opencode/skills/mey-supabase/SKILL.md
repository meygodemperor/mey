---
name: mey-supabase
description: Work with the shared Supabase project from Mey apps — MCP-first schema changes, RLS patterns for demo apps, seeding, and teardown. Use when an app needs tables, storage, or reads/writes against Supabase.
metadata:
  opencode/autoinvoke: false
---

# Mey Supabase workflow

All apps share ONE Supabase project (see `@meykit-architecture`).
App-private tables are prefixed `mey<app>_` (e.g. `meyember_tools`);
shared tables are `mey_*`. The only client pipe in app code is
`@meymatrix/supabase`; auth belongs to `@meymatrix/auth`.

## Schema changes: MCP first, always

- Use the Supabase MCP tools (search the catalog in execute):
  `list_projects` → `list_tables` (verify before creating) →
  `apply_migration` for DDL → `execute_sql` for seeds/verification.
- **Direct Postgres connections fail on this machine (IPv6).** Do not
  waste calls trying connection strings from .env.local — the MCP
  path is the path (Round 9 lesson).
- One migration per app feature; name it
  `<timestamp>_mey<app>_<thing>.sql` under `supabase/migrations/` in
  citadel AND apply the same SQL via MCP. Keep both in sync in the
  same commit.
- Verify after applying: `list_tables` shows your prefixed tables with
  `rls_enabled: true`.
- **Author split migration files first, in FK order** — core →
  content → engine → RLS/seeds. Apply each file's exact contents via
  `apply_migration` (in chunks if a file is large). Never write one
  giant file, apply it inline, then slice it back into files — the
  files are the source, authored before applying.
- **Seed files are ≤8 KB apply-units, split at authoring time (round 15
  law):** size each seed/migration file to fit ONE `apply_migration`
  call comfortably (≤8 KB), one file per apply chunk, named identically
  in the DB (migration name) and in the repo (filename). Never author
  one giant seed file, apply it inline in pieces, then slice it back
  into files afterwards — the sliced-back files diverge from what was
  applied. If a seed grows past 8 KB, split it into `…_part1.sql`,
  `…_part2.sql` at authoring time and apply each file whole.
- If a seed value must change after applying, patch the DB and the
  migration file in the same step, and say so in your report — a DB-only
  (or file-only) change is drift waiting for the next re-apply.
- **Mechanical apply-payload rule (round 16):** generate every
  `apply_migration` payload by reading the migration file on disk
  and chunking it verbatim — read the file, split at statement
  boundaries into ≤8 KB units if needed, name each unit after the
  file (the DB migration name = the repo filename). Never retype,
  paraphrase, or reconstruct SQL from memory into the payload: the
  file on disk is the only source, copy is mechanical (a script/`cat`
  of the exact bytes), so what applied is provably what is committed.
- **Post-apply policy diff:** when a chunk contained a policy
  `DROP`/`CREATE`, diff the live policy list (`pg_policies` via
  `execute_sql`, or the MCP policy listing) against the file's
  intent before moving on — a silently missed drop (name drift) or
  a duplicate create only surfaces later as a permissive-policy
  surprise.

## RLS patterns

- Demo/front-end apps (no login seat): enable RLS + permissive anon
  policies (`using (true)` for select/insert/update as needed) and say
  so in the migration header. Integrity then rests on CHECK/UNIQUE
  constraints — design for them (e.g. one vote per voter = unique
  (proposal_id, voter_name) + upsert).
- Real auth apps: policies keyed to `auth.uid()` per @postgres-rls.
  Never ship permissive policies on tables holding real user data
  without an explicit owner decision recorded in the migration.

## GRANT law — every table-creating migration carries its GRANTs

- **Every migration that creates a table carries that table's GRANTs in
  the same file, right after the CREATE TABLE** — never in a later
  migration, never only applied live. RLS policies do not grant access;
  without GRANTs the roles get permission denied despite perfect
  policies. Match the grants to the RLS design (anon demo surface vs
  authenticated seat surface):
  ```sql
  grant select, insert, update, delete on table public.mey<app>_things to authenticated;
  -- demo/front-end surface only (see RLS patterns above):
  grant select, insert, update on table public.mey<app>_things to anon;
  ```
  Sequences backing identity columns need their own grant
  (`grant usage, select on sequence …`) when inserts run as a granted
  role. Views follow the floor-counts pattern above (`grant select … to
  anon, authenticated` in the creating migration).
- **MCP/dashboard-created tables get SELECT-only defaults — warning:**
  a table created outside a migration file (Supabase SQL editor,
  dashboard table editor, an `apply_migration` payload that never lands
  in `supabase/migrations/`) does NOT inherit the ALTER DEFAULT
  PRIVILEGES you might expect: anon/authenticated typically hold SELECT
  only (or nothing), so writes fail with `permission denied` while reads
  mysteriously work and RLS looks guilty. After creating any table,
  verify with `select * from information_schema.role_table_grants
  where table_name = '…'` (or `\dp <table>`), then put the correct
  GRANTs into the migration file and apply them — the file is the law,
  the live DB is a copy.
- **Storage delete law: never delete from `storage.objects` directly.**
  `DELETE FROM storage.objects …` removes the index row while orphaning
  the object's bytes (and skips bucket lifecycle hooks) — the file
  becomes unaddressable garbage in the bucket. Deletes go through the
  Storage API, which removes row + bytes consistently:
  `supabase.storage.from(bucket).remove([path])` (server-side, service
  client or owner session). Same rule in seeds/teardown: if you must
  purge a bucket in SQL, re-create the bucket via API afterwards and
  say so in the migration header.

## Commons photo seeds: pre-seed audit (before seeding ANY commons_url)

- **Audit every `commons_query` before it enters a seed:** query Commons
  with `gsrlimit=5`, assert the winners are `mime=image/*` and landscape
  (width ≥ height) — portrait/square crops break fixed-ratio cards and
  SVG/PDF files break `<img>` slots outright.
- Batch it, don't hand-loop it: `node scripts/commons-candidates.mjs
  --file seeds.json --out /tmp/opencode/commons-sheet.png` (seeds = JSON
  `[{key, query}]`) applies exactly that api+filter and writes ONE
  contact-sheet PNG to eyeball in a single image read. Pick from the
  sheet, seed the winner's Commons URL.
- Record the audit result next to the seed (which file, which query) —
  an unaudited `commons_url` in a migration is a defect waiting for the
  first broken render.

## Seeds

- **FK-ordered seed checklist — parents before children, always:**
  write the insert list in dependency order and say the order out loud
  before running (e.g. merchants → payments → payouts →
  payout_payments → ledger / attempts / disputes…). A child-first
  order dies on the first FK violation mid-file and leaves a
  half-seeded database.
- **Read the migration file; `apply_migration` gets the file's exact
  contents** (the file is a ≤8 KB apply-unit — see above; never one
  giant file applied inline then sliced back) — never retype seed SQL
  from memory into `execute_sql`. Retyped seeds diverge (round 12: VALUES-length
  mismatch) and the file stops being the single source.
- Idempotent SQL only (`on conflict do nothing` / delete-then-insert
  scoped to your prefix). Timestamps relative to `now()` so seed data
  never goes stale in listings.
- **Single source: seeds live in the migration file.** Apply the file
  itself via `apply_migration` (schema + seed together). Never
  hand-copy VALUES lists into a separate `execute_sql` — round 12's
  copy diverged from the file and died on `42601 VALUES lists must
  all be the same length`, costing a rewrite + a back-edit.
- Write-path verification script (curl REST with anon key) is a good
  cheap gate before browser testing: insert → read back → clean up.

- **Seed-UUID preflight BEFORE writing seed-auth (shared-project law):**
  fixed UUIDs in any app's `scripts/seed-auth.mjs` live on the ONE shared
  Supabase project, so the order is: (1) grep the tree for UUIDs/prefixes
  already allocated (`grep -rn "seed-auth" scripts/ */scripts/` + the
  per-app prefix in each header), (2) run
  `node scripts/check-seed-uuids.mjs` (and scoped
  `node scripts/check-routes.mjs --app <dir>`) on the CURRENT tree,
  (3) only then allocate this app's per-app unique prefix (MeyHero:
  `7777…`/`8888…`) and WRITE the seed — never author first and preflight
  after. Record the allocated prefix in the seed-auth.mjs header comment
  so the next app's grep finds it. Duplicates across apps fail the gate
  (also wired into `scripts/check-routes.mjs`, scopeable with `--app` so
  another builder's stub doesn't fail your run). Never reuse another
  app's prefix.
- **Seed parity:** the UUIDs in `seed-auth.mjs` must match the profile
  rows (`user_id`) and every seed row that references them. After
  running a seed-auth script, verify its `id-matches=` lines and the
  profile links it prints, then re-run the UUID preflight. Changing a
  UUID means patching seed-auth, the seed migration, and the live rows
  in the same step — a file-only or DB-only change is drift.
- **Atomic ledger mints:** a status flip + ledger insert pair (any
  verify/mint flow) MUST land in one Postgres function/transaction —
  row-locked status/quorum re-check, flip + mint together, idempotent
  on replay, with a mint-once unique constraint as backstop (the
  `meyhero_verify_deed` pattern: app code passes computed points/note,
  the RPC re-checks and commits atomically). Never sequence two client
  writes (flip, then insert): a mid-sequence failure leaves a verified
  deed unminted with no retry path — the latent hole this replaces.
- **Atomic advance-RPC (canonical: `meyfoundry_advance_order`,
  `20261217160009_meyfoundry_rpc_advance.sql`):** a status machine advances
  ONLY through one `SECURITY DEFINER` RPC (`set search_path = ''`) that,
  in ONE transaction: `SELECT … FOR UPDATE` row-locks the entity, replays
  safely on a client op-id (same `p_client_op_id` returns current status,
  no double side-effects), re-checks the actor + role + session ownership
  inside the function, validates the transition against an explicit
  allowlist (`raise` on anything else), lands every side-effect (ledger
  reserve/consume/release rows, attribution stamps, history append) and
  the status flip together, and returns the new status. App code never
  sequences flip-then-side-effect writes and never trusts a client-sent
  current status — the RPC re-reads it under lock.
- **Floor-counts public-view pattern (canonical:
  `meyfoundry_floor_counts`, `20261217160017_meyfoundry_floor_counts.sql`):**
  when seat-only rows (authenticated read) need a signed-out presence
  (landing-page tallies), expose an owner-run view that selects ONLY the
  aggregates (`count(*) filter (where …)`) — no titles, owners, or costs —
  and `grant select … to anon, authenticated`. The view deliberately runs
  as owner (NO `security_invoker`) because the aggregate itself is the
  public surface; per-user views keep `security_invoker = true` so RLS
  still applies per row. Never loosen the base table's policy to publish
  counts — publish the count-shaped view instead.

## Shared-project session inheritance (cookie role rule)

All apps share ONE Supabase project, so a browser client can carry a
**sibling app's** auth session (same project, same browser): writes that
assume the `anon` role silently execute as `authenticated` (or the
reverse), and RLS behaviour differs by surface for reasons that look
like policy bugs but are not.

- **Writes to anon-insert tables go through a server route + service
  client** (`svc()`), never the browser client directly. The browser
  session must never decide the role a write executes under.
- **Discriminating test recipe (curl → in-page → Node), in that
  order:** (1) curl the REST endpoint with the anon key — establishes
  what the table/policy actually allows anon; (2) repeat the same write
  from the page's browser client — if curl passes and in-page fails,
  the inherited sibling session's role is the cause, not the policy;
  (3) repeat via a Node server client (service key) — the route path —
  which must pass. Fix the surface (route + service client), not the
  policy, when (1) and (3) pass and (2) fails.

## Money-RPC plpgsql traps (settlement/market functions)

The meyagency settle fixes (20261217223001–03) are the reference set —
one bug per migration, all in the payout path:

- **Loop-var alias collision:** a `FOR s IN (SELECT …)` loop variable
  named like a table alias or OUT param makes column references inside
  the loop ambiguous or silently wrong. Name loop vars distinctly
  (`stake_row`), alias query tables distinctly, and qualify every
  column inside the loop body with its table alias.
- **Dust/aggregate CTEs:** pro-rata payout rounding must be computed
  in ONE ranked CTE (floor shares + window `sum()` for the dust in the
  same pass, dust = pool − Σ floors applied +1 to the largest stakes)
  so payouts sum EXACTLY to the pool on the first write. Computing
  floors in one statement and dust in a second aggregate pass drifts
  (the 223002 bug) and the payout-once index forbids top-up rows.
- **Qualify OUT params:** assign `RETURNS TABLE` outputs explicitly
  (`outcome := p_outcome;`) and never let a bare column name in a
  `SELECT … INTO` collide with an OUT param of the same name (the
  223003 outcome bug) — alias selected columns (`select outcome as o
  into outcome`) or rename the local.

## Migration list-before-apply (parallel sessions)

Other sessions apply migrations to the same project concurrently.
Before choosing a filename/version and applying:

- `list_migrations` (live) AND `ls supabase/migrations/` (repo) —
  a version chosen from the repo alone collides when a parallel
  session applied theirs first (and vice versa: applied-but-uncommitted
  files exist in neither list until you look).
- Names are `YYYYMMDDHHMMSS_mey<app>_<thing>`; pick a timestamp after
  BOTH lists' maxima, re-list immediately before `apply_migration`,
  and apply the file's exact bytes named after the file (see the
  mechanical apply-payload rule above).
- **One `apply_migration` per execute call** — never batch two applies
  (or an apply plus other mutations) into one execute: a failure or a
  version collision must be attributable to exactly one migration.
- **23505 retry-once:** if `apply_migration` dies on `23505` (duplicate
  version/name — a parallel session applied first), re-run
  `list_migrations` ONCE, re-pick a timestamp after the new maximum,
  and retry the same file's bytes ONCE under the new name — never loop.
- **Policy loops go in one `DO $$ … $$` block:** DROP/CREATE POLICY
  sweeps over many tables are a single DO block looping the table list
  with dynamic SQL, e.g. `DO $$ DECLARE t text; BEGIN FOR t IN SELECT
  … LOOP EXECUTE format('DROP POLICY IF EXISTS … ON %I', t); … END LOOP;
  END $$;` — never N hand-written per-table statements in the payload.

## Incident law — blanket schema revokes are forbidden (2026-12-18)

Twice now a copied template line — `revoke insert, update, delete on
all tables in schema public from anon, authenticated` (first in
MeyLearn's RLS migration, copied into MeySuperpower's) — silently
stripped write grants schema-wide on the shared project. Reads kept
working, so apps looked healthy while every browser-direct write
dead-lettered (MeyAvatar board marks ate for a day, 2026-12-18).

- **Never** issue a blanket REVOKE (or GRANT) `ON ALL TABLES IN
  SCHEMA public` in a migration. Revoke/grant per-table, scoped to
  your app prefix. `scripts/check-routes.mjs` now lints for this and
  fails the build (historical MeyLearn file allowlisted, superseded
  by the restore migration — do not copy its pattern).
- RLS policies do not grant privileges: every migration creating a
  table carries its GRANTs in the same file (see GRANT law above),
  and `has_table_privilege` is the audit to run after applying.
- If writes mysteriously 403 across apps after a migration lands,
  check grants first: `information_schema.role_table_grants` +
  policy-vs-grant audit before debugging app code.

## Auth config + Management API token (2026-12-18)

- **URL Configuration (dashboard → Authentication):** Site URL
  `https://meyavatar.meyempire.com`; Redirect URLs are exactly the
  26 explicit entries — 13 prod on their REAL `mey*` domains
  (`meyavatar`, `meygateway`, `meyvanguard`, `meyfoundry`, `meyhero`,
  `meyagency`, `meycitadel`, `meyparadise`, `meygalaxy`,
  `meysuperpower`, `meymatrix`, `meysaviour`, `meysingularity` —
  all `.meyempire.com/**`) + 13 dev (`dev.<fleet-name>.meyempire
  .com/**` per `fleet.tsv`). No localhost/LAN/wildcard entries
  (owner law). **The `projects.tsv` domain-sub is the deploy-key
  fragment, NOT the public subdomain** — using the short slugs
  (`matrixweb.…`, `agency.…`) silently breaks those apps' OAuth
  returns (fallback to Site URL = MeyAvatar). Google login broke
  fleet-wide when Site URL sat at the `localhost:3000` default and
  the allowlist lacked the app origins — every OAuth return fell
  back to Site URL.
- **One Management API token exists:** `SUPABASE_ACCESS_TOKEN`
  (sbp_ PAT) lives ONLY in `meyavatar/.env.local`. Never copy it
  to `~/.zshrc` or other `.env` files — stale copies (a dead PAT
  sat in zshrc for months) make agents use the wrong token.
  Generate/rotate at dashboard Account → Access Tokens; values
  are never printed or pasted into chat — verify by script
  (status only). Publishable/anon and service-role keys are NOT
  Management API credentials (401 by design).

## Teardown (loop apps)

Drop in FK-safe order with CASCADE in one execute_sql, then re-list
to verify zero `mey<app>_` tables remain. Record the drop in the
round report; the migration file stays in git as history.
