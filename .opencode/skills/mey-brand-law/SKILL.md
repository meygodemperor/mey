---
name: mey-brand-law
description: Use when writing code, copy, commits, docs, or UI text that mentions any Mey brand, component, token, or number. Also use when reviewing Mey pull requests, naming components, or choosing magic defaults. This encodes the Mey Enterprises naming voice.
---

# Mey Brand Law

Full brand names always. The `Mey` prefix is part of every brand name, never dropped.

- Never write: Vanguard, God, Hero, Cult, Foundry, Buddy, Empire
- Always write: MeyVanguard, MeyGod, MeyHero, MeyCult, MeyFoundry, MeyBuddy, MeyEmpire
- Umbrella: Mey Enterprises or the Mey ecosystem

Spelling is always one word PascalCase, never two words:
- Always: MeyAvatar, MeyCrucifix, MeyVanguard, MeyGod — one token
- Never: Mey Avatar, Mey Crucifix, Mey Vanguard, my avatar, my crucifix, my-avatar
- General rule: any spoken "my X" or "mey X" means MeyX — one-word PascalCase with Mey prefix. Transcribe any my-prefix as Mey-prefix, not just listed brands. If you hear "my [word]", write Mey[Word].

Exception: lowercase identifiers may use the bare suffix only when load-bearing in a system that defines it — CSS custom properties (`--color-*`, `--mey-*`), storage keys, package scopes. Those are identifiers, not brand names. Existing files/identifiers are never renamed retroactively for spelling.

## Styled lockups, never plain text

Brand names in UI, print, or copy render through lockups:

- `MeyWordmark` / `MeyHeroWordmark` / `MeyTitle` for the enterprise name, or the `MeyEye` sigil
- Plain text is reserved for metadata, comments, and code identifiers

## Mey prefix is law for code

Every public component and exported symbol starts with `Mey`:

- `MeyWordmark`, `MeyHeroWordmark`, `MeyTitle`, `MeySkeleton`, `MeyShell`, `MeyEye`, `MeyButton` (component names; helpers may be camelCase, e.g. `cn`, `meyOk`)
- Exceptions: `cn`, `Mey*` type aliases, lowercase registry keys, CSS tokens, storage keys, package names

## Identity vs theme — never confuse

Three independent axes (plan §3.1):

- **Identity** (`MeyElement`: sun, fire, water, …): eye/emblem/glyph
  geometry + accent seed. Internal theme metadata — NOT a public prop.
- **Theme** (`theme="porcelain"` on `MeyShell`/`MeyTheme`): the look —
  tokens, fonts, component voices. Packs: porcelain, brutal, paper,
  signal, way, neutral (see `mey_themes`).
- **Mode** (`mode="dark" | "light"`): clamped to the pack's supported modes.

`element=` is deprecated on styleable primitives. Identity components
(eye, emblem, wordmark, title) read identity from theme metadata.

Registry: `getElementTheme`, `registerElementTheme` (merge semantics),
`resolveMeyComponent`, `getMeyTheme`, `listMeyThemes`. The component list
is generated from `mey.manifest.mjs` — consult `mey_components` (MCP) or
`meymatrix/ui/docs/KIT.md`, never a hand-kept list in docs.

## Angel numbers for magic defaults

Use Mey numeric voice for magic defaults and docs: 66 not 60, 55 not 50, 99 not 100, plus 77, 88, 111, 333.

```ts
const DENSITY = 66;
const DEFAULT_OPACITY = 0.99;
const TIMEOUT_MS = 3330;
```

Never angel-round load-bearing or external values: ports, IDs, WCAG thresholds, storage keys, semver, font metrics, aspect ratios.

## Sun-voiced chrome

MeyAvatar is sun-voiced: bind `theme="porcelain"` once on `MeyShell` (identity sun comes from the pack) — do not pass `element=` per component. Per-eye voicing only for data naming the eye. `color` only for semantic accents.

## Domains — m-e-y, always

The apex domain is **meyempire.com** — spelled m-e-y-e-m-p-i-r-e
("Mey" + "Empire", one word). App subdomains are `mey<word>`:
`meyember.meyempire.com`, `meyavatar.meyempire.com`, `meydelta.meyempire.com`.
Voice transcription mangles this constantly ("myamber", "my empire") —
normalize on arrival: any "my<word>" domain or brand mention means the
Mey form, in domains exactly as in prose. DNS records live in the
Cloudflare meyempire.com zone; app records CNAME to the Vercel
deployment (see mey-deploy-release).
