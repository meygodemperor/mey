# @meyvoid/core

Generic shared core for the MeyVoid umbrella — sigils, eye tracking, QR codes,
venue maps, ambient backgrounds, angel numbers, design tokens, money, images,
Supabase factories, Zustand persistence, auth gate, UI primitives.

Source-only package: `exports` point straight at `./src/*.ts`, consumed with
`transpilePackages: ["@meyvoid/core"]`. No build step.

## Modules

| Path | What |
|---|---|
| `.` | Barrel: tokens, money, images, store, auth, UI |
| `./sigils` | Generated brand sigil geometry (7 brands) |
| `./eye` | `MeyEye` watchful eye + shared gaze manager |
| `./qr` | `MeyQR` + `qrSvg` — QR with sigil center |
| `./map` | OSM geo math + canvas sigil painter |
| `./backgrounds` | Ambient canvas/CSS background layers |
| `./angel` | Angel-number recognition |
| `./cn` `./tokens` `./brand` | Classnames, tokens, brand type |
| `./styles/theme.css` | Base theme (brands extend it) |

## Dev

```bash
pnpm typecheck
```

Sigil geometry is generated from canonical masters, never hand-edited:

```bash
# from the umbrella repo
meyvoid-tools sigils generate --all --check
```

## Release

```bash
export NPM_TOKEN=<automation-token>   # never commit this
bash scripts/release.sh [patch|minor|major]
```

Bumps the version, commits + tags, publishes to npm (public), verifies on
the registry, pushes tag. Publish order matters: `@meyvoid/core` first,
then dependents. First-ever publish of a scope also needs the npm org
(`@meyvoid`) to exist with your user as member — otherwise HTTP 403.
