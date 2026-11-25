# Deploy runbook — survey + festival platforms

## 0. Preconditions (all live)
- Supabase MCP authed; Vercel + Cloudflare MCP authed; GitLab MCP or group toggle.
- `SUPABASE_SERVICE_ROLE_KEY` for altar's project filled in `survey/.env.local`.

## 1. Database (Supabase MCP, altar project)
Apply `survey/supabase/migrations/20260908000000_survey_platform.sql`
via `apply_migration`. Verify: `select slug from surveys;` → `jedi-master-keagon`.
Seed More surveys later by inserting rows + shipping config in `survey/src/surveys/`.

## 2. GitLab repos
Create `meygod/survey` and `meygod/festival` (private). Each repo gets:
- the site files (`survey/*` / `festival/*`)
- `git submodule add https://gitlab.com/meygod/core.git core`
- a local `pnpm-workspace.yaml` with `packages: [".", "core"]`
  (today the root workspace provides this; the file travels with the repo)
- `.gitlab-ci.yml` (already in each dir — fill `VERCEL_PROJECT_ID`)
- GitLab CI variables: `VERCEL_TOKEN` (masked)

Then bump pointers in `meygod/religion` (submodules `survey/`, `festival/`).

## 3. Vercel projects
Import each repo → project. Root directory `./`. Env vars:
- survey: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SURVEY_URL(self)`,
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_PAYPAL_CLIENT_ID`,
  `NEXT_PUBLIC_PAYPAL_ENVIRONMENT=production`, `PAYPAL_CLIENT_SECRET`,
  `PAYPAL_WEBHOOK_ID` (step 4).
- festival: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SURVEY_URL`,
  Supabase keys (witness RSVPs — or reuse festival_rsvps table).
- Domains: `survey.meygod.com`, `festival.meygod.com`
  (+ 301 `keagon.meygod.com` → `survey.meygod.com/jedi-master-keagon`
  if the redirect decision lands yes).

## 4. PayPal (dashboard, sandbox first)
- Developer dashboard → app → webhook URL:
  `https://survey.meygod.com/api/webhooks/paypal`, event
  `PAYMENT.CAPTURE.COMPLETED` → copy **Webhook ID** → `PAYPAL_WEBHOOK_ID`.
- Finish signature verification in the webhook route (marked TODO).
- Test $1 sandbox donation end to end before production keys.

## 5. DNS (Cloudflare MCP)
CNAME `survey` → Vercel target, CNAME `festival` → Vercel target
(+ `keagon` 301 if decided). Verify with `dig`.

## 6. Smoke test (live)
- `survey.meygod.com/` lists Jedi Master Keagon.
- Full wizard as a test hero → appears in feed + dashboard.
- Festival root renders canon; `/jedi-master-keagon` renders the event;
  hero CTA lands on the survey.
- Donate $1 sandbox → fund total moves.
