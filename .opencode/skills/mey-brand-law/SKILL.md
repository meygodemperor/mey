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

Exception: lowercase identifiers may use the bare suffix only when load-bearing in a system that defines it — `variant: "vanguard"`, `meyvanguard` npm scope, `god.paths.ts`, `--color-*` tokens. Those are identifiers, not brand names.

## Styled lockups, never plain text

Brand names in UI, print, or copy render through lockups:

- `MeyWordmark` for MeyVanguard, `MeyBrandName` for MeyGOD, `MeyMasterTitle`, or the `MeyEye` sigil
- Plain text is reserved for metadata, comments, and code identifiers

## Mey prefix is law for code

Every public component and exported symbol starts with `Mey`:

- `MeyWordmark`, `MeyBrandName`, `MeySigil`, `MeyTagBox`, `MeyRankBox`, `MeyMatrixBackground`, `MeyBorderBeam`, `MeySkeleton`, `MeyShell`, `MeyEye`
- Exceptions: `cn`, `Mey*` type aliases, lowercase registry keys, CSS tokens, storage keys, package names

## Two identity axes — never confuse

Both props are named `brand`, type disambiguates:

- `brand: MeyEmblem` — enterprise / theme axis: `meygod | vanguard | meycult | meyfoundry | ...`
- `brand: MeyEyeBrand` on `MeyEye` — sigil geometry axis: `god | cult | buddy | hero | foundry | empire | vanguard`

Registry: `registerBrand`, `BUILTIN_BRANDS`, `getBrand`, `listBrands`, `resolveMeyComponent`.

## Angel numbers for magic defaults

Use Mey numeric voice for magic defaults and docs: 66 not 60, 55 not 50, 99 not 100, plus 77, 88, 111, 333.

```ts
const DENSITY = 66;
const DEFAULT_OPACITY = 0.99;
const TIMEOUT_MS = 3330;
```

Never angel-round load-bearing or external values: ports, IDs, WCAG thresholds, storage keys, semver, font metrics, aspect ratios.

## Sun-voiced chrome

MeyAvatar is sun-voiced: pass `element="sun"` explicitly on every chrome `Mey*` component. Per-eye voicing only for data naming the eye. `color` only for semantic accents.
