# MeyCult Early Access — Session Notes

**Purpose:** everything learned while attempting the Early Access build, so it can be
redone deliberately later. The build itself was reverted this session; this document
is the one artifact kept.

---

## 1. The plan (source of truth)

`citadel/meycult/lore/early_access/`

- `Initial Transcriptions.md` — 13 handwritten notebook pages, transcribed.
- `Initial Plan.canvas` — original Obsidian canvas.
- `Initial Plan Refined.canvas` — the **adopted** refinement.
- `initial_plan_pages/page-01…13.HEIC` — source scans.

**Essence:** EA ships the **main game loop only** across 7 pages, landing-first.
Unveil target: **Fri 16 Oct 2026, 19:00 SAST** (`core/src/unveil.ts`). Warframe analogy
throughout. Real wallet, items as NFTs, Prophecy shaped like Polymarket, first-come cult
leaders.

| Page | New route | Old route | Owner |
|---|---|---|---|
| Atlas | `/atlas` | `/quests` | MeyVoid |
| Pyramid | `/pyramid` | `/heroes` | MeyGod |
| Bazaar | `/bazaar` | *(kept)* | MeyIlluminati |
| Prophecy | `/prophecy` | `/prophecies` | MeyWay |
| Treasury | `/treasury` | `/library` | MeyMandala |
| Alchemy | `/alchemy` | `/forge` | MeyMasonry |
| Occult | `/occult` | `/oracle` | MeyCross |

**Explicitly OUT for EA:** pack opening, hero progression, full cards/card-editor, atlas
metagame, quest voting (lock-in only), roguelike combat, item trading, socials beyond
comments, full exchange/merch, hero card NFTs.

**Quest loop:** find prophecy → lock build + cult → wager (any amount, any coin) → perform
task → cult leader sets resolution (locked) → pot split → reward loops back. Winners
level, losers die. Most-points cult takes its win condition. First-come cult leader for EA.

**Cult ranks:** 4 tiers. Reach tier 2 anywhere; tier 4 only in the joined cult; opposite
cult capped at 1. Joined = 2 minors + 1 major; unjoined = 1 minor + 0 major.

**Cards:** Relic (base) / Tarot (support mods) / Hero (aura, post-EA). EA = tarot mods only.

---

## 2. Citadel state (pre-build)

- `citadel/meycult/app` — Next 16 PWA, port 3101. Landing `/`, `whitepaper`, `countdown`,
  `offline` real; the 7 control routes were identical `ControlShell` placeholders under the
  **old** names. Shell = `SiteShell` → `MeyShell config={MEYCULT_CONFIG}`, `MeyCultNav`,
  `MeyAppFooter`. PWA via `@meygod/pwa`.
- `citadel/meycult/core` — brand layer: `MEYCULT_CONFIG`, 7-cult canon (`cults.ts`), lore
  (`lore.ts`), unveil (`unveil.ts`), `MeyCultNav`, `MeyCultBackground`, countdown, and 7
  landing interactives (mock).
- Foundation: `@meygod/ui` (primitives), `@meygod/core` (shell/registry/MeyEye/customize/
  PWA), `@meygod/auth` (Supabase), `@meyvanguard/core` (reference brand core).
  One-way deps: `ui ← core ← brand core ← app`.
- `citadel/supabase/migrations` — only `meygod_*` + `meystream_*`. No game schema.
- `citadel/scripts` — `deploy.sh`, `projects.tsv`, `check-routes.mjs`, `docs.mjs`.

---

## 3. Old prototypes (abyss) + Vercel findings

- `abyss/_serial-pass/meycult-api` — **the only complete backend**: FastAPI, Polymarket
  Gamma ingestion (`polymarket/client.py`, `formatter.py`), DeepSeek extraction,
  **parimutuel settlement with 5% fee** (`resolution/service.py`, unit-tested), dual-currency
  FATE/INFLUENCE treasury ledger, hero detection patterns. ⚠️ Its `.env` has **live-looking
  secrets (Supabase keys, `TREASURY_PRIVATE_KEY`, DeepSeek, CDP)** — rotate, never reuse.
- `abyss/meycult-landing` — v2 landing (Fourthwall shop stack, crowdfunding, YouTube,
  whitepaper). `abyss/obelisk` is a **byte-identical duplicate** of it.
- `abyss/snap-12laborsofgodemperor` — richest game corpus:
  `labor-01/prototype/src/types/index.ts` (≈420 lines) + `stores/gameStore.ts` (≈642 lines):
  virtues, items, quests, payouts, market; plus design canvases (virtue tiers, item taxonomy,
  atlas/bazaar/admin specs).
- Published `@meycult/core@0.2.0` / `@meyvoid/core@0.2.1` tarballs in `abyss/npm-packages`.
- **Vercel:** `app.meycult.com` = project `meycult-app` (`prj_m2Fs…`, Vite) backed by GitHub
  `meycult/app` — **the repo was deleted**. Deployment file-tree API returns nothing, source
  maps 403. **Nothing recoverable** from Vercel. Other projects: `meycult-api` →
  `api.meycult.com`, `meycult-landing` → `meycult.com`.
- **Zero Solidity / contract code anywhere under `/mey`.** Contracts exist only as
  whitepaper prose (7 ERC-20 cult coins, ERC-1155 items, custodial escrow on Base).

---

## 4. Decisions locked (this session)

ledger-simulated wallet (no on-chain) · 7 cult coins · tarot mods only · no roguelike,
lock-in only (no voting) · rename routes outright (old URLs 404) · Supabase + Next route
handlers · `@meygod/auth` · landing hooks use **live data** · Alchemy owned by **MeyMasonry**
· everything by 16 Oct.

---

## 5. Architecture that was built (to rebuild deliberately)

- **Routes:** renamed 6 dirs to the refined names, updated canon slugs, SW precache bumped.
- **Schema** (`meycult_*` migration): profiles (+auto-create trigger mirroring
  `meygod_profiles`), ranks, **append-only ledger wallet**, prices, prophecies, quests,
  wagers, tarot cards, quest points, comments, recipes; RLS fail-closed; seeded prices +
  recipes. Reuses `public.meygod_touch_updated_at()`.
- **Data layer** (`app/src/lib/game/`):
  - `types.ts` — domain types.
  - `coins.ts` — 7 cult coins derived from the canon.
  - `seed.ts` — 10 prophecies + 7 recipes + price feed.
  - `engine.ts` — `settleParimutuel` (per-coin, 5% fee, refunds), `tierForXp`, drift.
  - `store.ts` — in-memory singleton (`globalThis`) with wallet/wager/craft/trade/cards/comments.
  - `session.ts` — request-cookie identity (demo fallback).
- **API** (`app/src/app/api/`): prices, prophecies[+slug], wallet, quests[+id/wager],
  cults[+join], alchemy/{recipes,craft}, bazaar/trade, cards, comments, resolve,
  sync/polymarket (501 stub). Context-free GETs marked `force-dynamic`.
- **Landing live hooks:** price ticker, prophecy preview, wallet teaser, spell preview,
  tarot pack fetch `/api/…` with mock fallback (`core/src/lib/useLive.ts`).
- **7 pages:** real UI per control (Atlas lock/wager, Prophecy explorer + detail + comments,
  Occult cult carousel/ranks/join, Pyramid hero + tarot sockets + pack, Treasury MeySolar +
  inventory + ledger, Alchemy recipes + summon, Bazaar 7-coin exchange + shop).
- **Tests:** `app/test/{game,api}.test.ts` — 32 checks (engine math, full quest loop, route
  handlers), runnable via `pnpm --filter @meycult/app test` (needs `tsx` devDep).

---

## 6. Gotchas learned (keep these)

- **A wager must not lock the quest on the first bet.** Set only the first-come leader and
  leave the quest `OPEN`, or every quest vanishes from the Atlas after one bet.
- Next statically caches route handlers that don't touch cookies → add
  `export const dynamic = "force-dynamic"` for live data.
- `next/headers` `cookies()` breaks standalone route testing → read the `cookie` header off
  the request instead; it's portable and testable.
- A package's `"."` export that pulls in JSX can't be imported by plain Node tests → expose
  JSX-free subpaths (e.g. `./cults`) if you want the game layer testable.
- The `/mey` git repo has **no commits** — always commit a baseline before big work.
- Angel-number doctrine applies to magic defaults only, never real/external values.
- Verify with scoped `pnpm --filter <pkg> typecheck` / `test` / `docs:check`; never
  full-workspace build/typecheck.

---

## 7. Still open / not done

Auth is a demo cookie, not `@meygod/auth` + Supabase · persistence is in-memory (schema
written, not wired) · Polymarket ingestion is a stub · no live browser check performed ·
deploy target (app.meycult.com vs meycult.com) undecided.

---

## 8. Recommended resume

1. **Commit a baseline first.**
2. Rebuild smallest-first: route rename → schema → data layer (start from `engine` +
   `store`; they're the tested core) → **one** page (Prophecy) end-to-end → expand.
3. Reuse `snap-12laborsofgodemperor` for the game model and `_serial-pass/meycult-api` for
   settlement/ingestion (rotate its secrets; don't port them).
