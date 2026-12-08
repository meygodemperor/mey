---
name: mey-deploy-release
description: Use when deploying any Mey project to Vercel or changing deploy config, domains, or projects registry. Encodes one-project-at-a-time Mey deploys.
---

# Mey Deploy Release

Each Mey project deploys individually, never whole citadel.

- Script: `citadel/scripts/deploy.sh` — bundles only app + kit into `.deploy/<name>/`
- Registry: `citadel/scripts/projects.tsv` — key, app-path, vercel-project-id
- Run via pnpm from `citadel/`: `pnpm deploy:vanguard`, or `pnpm deploy:mey <key>`

## Rules

- Tree must be clean before deploy: commit scoped work, push via sanctioned flow, then deploy. Deploy means finished and leaving machine.
- Vercel Root Directory is app path, e.g. `inspiration/meyvanguard`, with `sourceFilesOutsideRootDirectory` on
- Install pins `pnpm@10` — pnpm-8 lockfile breaks on Node 22
- Custom domains on Cloudflare under `meygod.com` as `CNAME <sub>` to `57596df72efc9acc.vercel-dns-017.com`, `proxied: false`. `cname.vercel-dns.com` is legacy fallback.
- Script is currently MeyVanguard-shaped — extends bundle globs before deploying differently-shaped project like `@meycult/app`.
- Deploy only when user says so, never on agent decision. After deploy, report build clean as receipt.
