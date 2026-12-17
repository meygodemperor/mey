# AGENTS.md — MeyFoundry

The earth enterprise (Equipment layer): "Superhero Gadgets & Suits" —
the first fabrication factory. An installable PWA on the `earth` theme
pack (dark canonical forge + light blueprint), deployed at
meyfoundry.meyempire.com. Dev port 3129.

Seat pattern: `MeyAxialNav` top-level via `src/components/AppSeatNav.tsx`
(full seven-eye row, eyes only, no rightSlot; earth enthroned centre).
Account + Forge/Blueprint mode controls live in the footer surface
(`FoundryAccountBar` + `ModeSwitcher`, `data-testid="mode-<value>"`),
never in the nav row. The factory shelves ride the Avatar seat ritual:
`/shelves` is the selector page (expanded `MeyMandalaTabs` owns the
screen); catalogue/workshop/materials/loadout/forge are sub-pages
carrying the minimized card (`FactoryTabs`).

Surfaces:

- `/` Factory front door — derived stats (catalogue count, ledger stock
  value, open orders), catalogue preview, floor explainer, 3D forge door
- `/catalogue` — gadget/suit catalogue (public read); photos labelled
  `Commons illustration` (credit kept) / `Builder photo` (uploads
  bucket) / honest spec plate; signed-in bench adds items + photos
- `/orders` — workshop queue (seat): commission builds with a material
  bill; forgemaster advances design → reserved → in_forge →
  quality_check → delivered (attribution-stamped; ledger moves atomic
  in the RPC). Offline advances queue in IndexedDB and flush via the
  PWA mount (`src/lib/offline.ts`)
- `/materials` — stock derived from the ledger view (on-hand / reserved
  / available / value), lots, forgemaster lot receipts, ledger history
- `/loadout` — loadout planner: hero → loadout → worn/carried/stowed
  (`MeyMandalaTabChain` surface), assign/unassign catalogue gear
- `/forge` — the original 3D costume forge (kept; `/render` + `/poster`
  deterministic tooling routes stay nestled under it)
- `/settings` — seat card, demo seats, install note
- `/offline` PWA fallback; login/signup via seat wiring (`src/proxy.ts`
  guards `/orders`, `/materials`, `/loadout`)

Backend (shared Supabase project, `meyfoundry_` prefix; migrations
`supabase/migrations/20261217160001…16`):

- `meyfoundry_profiles` — forgemaster/hero seats (demo: Mina Hart
  forgemaster + Juno Vale hero, `scripts/seed-auth.mjs`, password on
  the login page)
- `meyfoundry_items` catalogue · `meyfoundry_materials` + `_lots` stock
  · `meyfoundry_ledger` append-only truth (no direct writes — the
  definer RPCs `meyfoundry_create_order` / `_advance_order` /
  `_receive_lot` are the only writers)
- `meyfoundry_orders` + `_order_lines` (status machine + history),
  `meyfoundry_loadouts` + `_loadout_items`; views `meyfoundry_stock`,
  `meyfoundry_order_costs` — every number derives from the ledger
- Storage bucket `meyfoundry-uploads` (public read, authenticated
  write) for builder photos

Mutations go through route handlers (`/api/orders`, `/api/materials`,
`/api/items`, `/api/loadouts`) — never direct browser writes to
orders/ledger.

Verify: `pnpm --filter @meyfoundry/app typecheck`,
`node scripts/check-routes.mjs`. Screenshot every page desktop + 390px
in both modes after visual changes. Prod PWA check: exactly one
service-worker registration on the deployed origin.
