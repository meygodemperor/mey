# MeyPower Academy

Superhero life coaching for **kids 7–14** (parents buy) and **adults 18–45** in Bellville, Cape Town. Built on `@meymatrix/ui` with the `lightning` element.

The practice is one-to-one, parent-first for kids, and starts with a paid **Hero's Call** (30 minutes online, R350, credited toward a package within 7 days). There is no free session and no card checkout — requests are confirmed by email and paid by EFT.

## Routes

- `/` — kids-first home: the villains, the Hero's Code, pricing, process, Charter Crew, studio and parent deal.
- `/adults` — the calmer editorial track: villains, the Hero's Journey, method, evidence and adult FAQ.
- `/book` — the Hero's Call request form.
- `/consent` — printable parent/guardian consent and emergency-contact form (noindex).
- `/privacy` and `/terms` — coaching privacy notice and terms.
- `/api/apply` — validates the request and sends it through Resend.

## Run

```bash
pnpm install
pnpm dev:meypower      # http://localhost:3106
```

## Environment

Copy `.env.example` to `.env.local` and fill in:

- `RESEND_API_KEY` — Resend API key for Hero's Call emails.
- `APPLY_TO` — where requests land (default `meypower@meyempire.com`).
- `APPLY_FROM` — a sender on a domain verified in Resend.

## Before launch

1. **Founder** — add a name, a short story and a portrait to `FOUNDER` in `src/lib/content.ts` when ready. The site currently uses the emblem plate and the practice story, not an invented bio.
2. **Email** — verify `meyempire.com` in Resend and create `meypower@meyempire.com`.
3. **Address** — keep the exact street address out of the site; it is shared when a session is confirmed. `CONTACT.street` currently says Bellville only.
4. **Testimonials** — the cards on the site are clearly labelled sample layouts. Replace them with real Charter Crew feedback and permission before launch, or remove them.
5. **Consent** — the `/consent` page is a printable form. Decide whether you also want a digital signature flow.
6. **Claims** — do not add clearance, certification, first-aid or insurance claims until they are true. The site intentionally makes none.
7. **Deploy** — the app is not deployed as part of this change. `scripts/deploy.sh` is still MeyVanguard-shaped and needs a `@meymatrix/ui` variant before a Vercel deploy.

## Checks

```bash
pnpm --filter @meypower/site typecheck
pnpm docs:check
```

Never run the full workspace build as a check. The route check is included in `docs:check`.
