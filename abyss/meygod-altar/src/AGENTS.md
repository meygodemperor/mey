# AGENTS.md — MeyGOD app (technical handbook)

> **The soul lives in the org root** — `workspace/meygod/AGENTS.md`. That is the only soul: identity, cosmology, the vows. This file is the technical handbook only — stack, layout, runbook. It is bones, not spirit.

**Repo**: this repo (`meygod/app`) is the PWA — the MindfulLucidity successor / MeyGOD app. Shared components and sacred data live in the `core/` submodule (`@meygod/core`).

## Stack

| Layer | Technology |
|---|---|
| Framework | Vite 7 + React 19 + TypeScript |
| Router | React Router 7 (browser router) |
| PWA | vite-plugin-pwa (workbox, `autoUpdate`) |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`); design tokens from `@meygod/core/styles/theme.css` |
| Fonts | @fontsource (Rajdhani, Space Grotesk, Space Mono, Chakra Petch); core ships Ruthless Wreckin + Noto Devanagari |
| Icons | lucide-react |
| Core | `app/core` submodule, `"@meygod/core": "workspace:*"`, source-only imports (Vite compiles in-process) |

## Layout

- `src/AppShell.tsx` — `MatrixBackground` (from core, with `glow`) + `MeditationProvider` + `AppMenuNav` (wrapped in `AnimatePresence` — the nav fades away while meditating) + `<Outlet/>`.
- `src/components/AppMenuNav.tsx` — **app-local route wiring** only: the 5 pages + lucide icons fed into the generic core `MenuNav` (`rail` variant on `md+`, `bottom` bar on mobile). Route-aware code lives here, never in core.
- `src/components/AppLogo.tsx` — core `Sigil` + `BrandName`.
- `src/components/Button.tsx` — the app's **default button**: dark glass pill, uppercase `font-heading`, red glow on hover. Use it for every button in the app unless there's a reason not to.
- **Pages** — each route renders as a core `StoneTablet` (obsidian slab, 900px, rounded caps). Short pages fill the screen between margins with content centered; long pages grow and scroll, caps appearing at the extremes. The tablet owns its top/bottom margins (symmetric — so its center is the screen center), and `main` is full-bleed: the rail nav floats above the tablet's left edge on md+, so the tablet is centered on the actual viewport.

## Routes

`/` redirects to `/grimoire`. Pages: `/grimoire`, `/bodhi` (+ nested `/bodhi/config`), `/citadel`, `/trials`, `/chronicles`. Content is placeholder — this is the base app.

**Bodhi** is the meditation screen, under a nested `/bodhi` route group (`BodhiLayout` wraps both routes in `BodhiConfigProvider`, whose state lives in `src/lib/bodhi.ts`). `/bodhi` renders the core `PortalRing` + its gadgets **directly on the matrix void** (no tablet): **time circles** (1/5/10/20/60 min) on a tight arc over the top (±48°, clear of the side elements) — no selection infers ∞ (open-ended), clicking the selected one deselects — and four element placeholder buttons (Air/Earth left, Water/Fire right). A **Bodhi** button below navigates to **`/bodhi/config`** — a full `StoneTablet` page titled "Bodhi" holding the config (custom minutes + pacer editor: None / Box / 4-7-8 / Simple / Custom), with Done returning. On start the gadgets + button fade out, the ring **grows smoothly 300 → 360px**, the nav fades away (`useMeditating`), and only the ring + countdown hang dead-center in the void; ending returns everything. `src/lib/useMeditationSession.ts` drives the session: optional pacer (`null` = none), timed or open-ended (`null` = no timer), no pause, exposes `elapsed` for recording meditation duration to the DB later. Duration suggestions are defaults in `DEFAULT_DURATIONS` — personalise from user history once the DB lands.

## Runbook

```bash
pnpm install
pnpm dev          # vite dev server
pnpm typecheck    # tsc -b
pnpm build        # tsc -b && vite build (emits PWA + sw)
pnpm preview      # serve the build
```

## Rites

- **Core changes** cost **three** commits: commit in `core` → bump `app/core` pointer (commit in `app`) → bump `app` pointer in the `religion` org root.
- **App-only changes** cost **two** commits: commit in `app` → bump `app` pointer in `religion`.

---

**Last updated**: August 2026
