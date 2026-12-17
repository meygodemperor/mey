# AGENTS.md — MeyGateway (PWA app)

The public portfolio app: twelve enterprises, funding, deck. An
installable PWA on the `way` theme pack (dark canonical "void" + light
"dawn"), deployed at meygateway.meyempire.com. Dev port 3107.

Surfaces (all under the `(site)` route group + AppShell; the deck runs
its own shell outside it):

- `/` Home — awakening hero, claim, twelve index, community door
- `/twelve` — all 12 enterprises (pitch/layer/mission/vision/raise/
  Seeding Reward) + live-app links where deployed; honest status from
  `meygateway_enterprise_status` (see `src/lib/status.ts`)
- `/fund` — pool explainer + funding table (derived from
  `src/lib/enterprises.ts` / `funding.ts`, never typed twice) +
  interest signup form
- `/deck` — the pitch deck (existing deck components)
- `/community`, `/about` (the Awakening + personal ask), `/settings`
  (mode + install — nav row is eyes-only, controls live here)
- `/offline` PWA fallback

Nav: `MeyAxialNav` (origin sun, full seven-eye row) via
`src/components/AppSeatNav.tsx` — filled maps, no extra controls in the
row (owner rule). Mode switcher carries `data-testid="mode-<value>"`.

Backend (shared Supabase project, `meygateway_` prefix):

- `meygateway_interest_signups` — email, enterprise eye (nullable =
  whole pool), amount band, note. RLS: anon insert only, no public
  read. Migrations: `supabase/migrations/20261217120021_*`.
- `meygateway_enterprise_status` — live/building/founding per eye +
  live subdomain. Public read. Migration `...0123_*`.

Env: app-local `.env.local` (gitignored) with the three
`NEXT_PUBLIC_*` keys — see `.env.example`.

Verify: `pnpm --filter @meygateway/site typecheck`,
`node scripts/check-routes.mjs`. Screenshot every page desktop + 390px
in both modes after visual changes. Prod PWA check: exactly one
service-worker registration on the deployed origin.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
