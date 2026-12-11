---
name: meykit-architecture
description: Use when creating, editing, or reviewing any package in the citadel pnpm workspace, adding kit components, wiring apps to the kit, or checking imports and dependencies. Enforces the Mey kit versus apps boundary.
---

# MeyKit Architecture

`/mey/citadel` is the single pnpm workspace and build root.

Shape — read it, never recite it (enumerated lists go stale):

- Workspace membership (kit packages, apps, template exclusion) is
  `citadel/pnpm-workspace.yaml` — the single source of truth.
- Deployable projects + ports/registry rows are
  `citadel/scripts/projects.tsv`.
- Component/theme/token facts are the `meymatrix` MCP over
  `meymatrix/ui/mey.manifest.mjs`.
Ask those three before naming any app or package from memory.

## Two layers, one direction

1. `@meymatrix/*` — shared kit. UI owns elements, supabase is the only pipe, auth owns account, pwa owns offline kit. Kit never imports apps.
2. Apps — the workspace app members in `pnpm-workspace.yaml` — depend on kit via `workspace:*` and render it. App logic lives in app, never in kit.

## Agent tooling (MCP)

`citadel/.opencode/` wires a local `meymatrix` MCP server (`tools.meymatrix.*`): component/theme/token lookups, paste-ready usage, contract validation, theme drafting, and generator tools (approval-gated). Consult it before writing UI — it derives every answer from the manifest, so it cannot drift. Skills: `meymatrix-ui` (advertised router), `mey-new-app`, `mey-new-component`, `mey-new-element`, `mey-theme-design`, `mey-recreate`, `mey-design-review` (others explicit-only — load by reading `.opencode/skills/<name>/SKILL.md`, relative to the citadel root). Kit sessions should open in `/mey/citadel` so citadel skills resolve.

Direction is one-way: kit ← apps. Apps never import each other.

## Rules

- Depend via `workspace:*`. Consumers list kit packages in Next `transpilePackages` because kit is source-only.
- Every package extends `tsconfig.base.json` strict TypeScript.
- React Server Components by default, add `"use client"` only for interactivity.
- Never override a theme — only add themes. Brand `cssVars` apply scoped, never globally on `:root`.
- Public styling vocabulary is `theme=` (MeyShell/MeyTheme). `element=` is deprecated on styleable primitives; identity comes from theme metadata. One implementation per component — differentiation is tokens + variants in theme packs, never forks.
- Prefer reusing a `Mey*` component over writing a new one. Extend via emblem re-skin, re-style, re-build — never fork.
- Legacy overrides resolve via `resolveMeyComponent(element, key, FallbackImpl)`; new voices go in theme-pack CSS slots, not overrides.
- `@meymatrix/supabase` is the only Supabase pipe. `@meymatrix/auth` owns signUpWithPassword/signInWithPassword/signOut (client) + session helpers (server).
- Kit packages are the `@meymatrix/*` members in `pnpm-workspace.yaml` (the showcase `dev` app is an app, not a library — nothing depends on it). Removed generation `@meygod/*`, `@meyvanguard/*` must not be imported.
