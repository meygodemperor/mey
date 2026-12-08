---
name: meykit-architecture
description: Use when creating, editing, or reviewing any package in the citadel pnpm workspace, adding kit components, wiring apps to the kit, or checking imports and dependencies. Enforces the Mey kit versus apps boundary.
---

# MeyKit Architecture

`/mey/citadel` is the single pnpm workspace and build root.

Shape:

```
citadel/
  package.json
  pnpm-workspace.yaml
  tsconfig.base.json
  scripts/deploy.sh
  scripts/projects.tsv
  supabase/migrations/
  meymatrix/ui, supabase, auth, font, dev, pwa, editor
  meyavatar, meygateway
```

## Two layers, one direction

1. `@meymatrix/*` — shared kit. UI owns elements, supabase is the only pipe, auth owns account, pwa owns offline kit. Kit never imports apps.
2. Apps — `meyavatar`, `meygateway` depend on kit via `workspace:*` and render it. App logic lives in app, never in kit.

Direction is one-way: kit ← apps. Apps never import each other.

## Rules

- Depend via `workspace:*`. Consumers list kit packages in Next `transpilePackages` because kit is source-only.
- Every package extends `tsconfig.base.json` strict TypeScript.
- React Server Components by default, add `"use client"` only for interactivity.
- Never override a theme — only add themes. Brand `cssVars` apply scoped, never globally on `:root`.
- Prefer reusing a `Mey*` component over writing a new one. Extend via emblem re-skin, re-style, re-build — never fork.
- Components resolve via `resolveMeyComponent(brand, key, FallbackImpl)`.
- `@meymatrix/supabase` is the only Supabase pipe. `@meymatrix/auth` owns signUp/signIn/signOut.
- Current kit: `@meymatrix/ui`, `font`, `pwa`, `supabase`, `auth`, `dev`. Removed generation `@meygod/*`, `@meyvanguard/*` must not be imported.
