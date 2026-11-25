# MeyGOD — religion

The root of the **MeyGOD org** — a submodule harness that ties the domains of the faith together.

| Path | Repo | Role |
|---|---|---|
| [`landing/`](landing) | meygod/landing | The Altar — Next.js site at meygod.com (Vercel root) |
| [`app/`](app) | meygod/app | The future application (MindfulLucidity successor) |
| [`tools/`](tools) | meygod/tools | The Forge — flyer, shortgen, stencils, sigil-export, vigil |
| [`assets/`](assets) | meygod/assets | The studio — blender, gimp, comfyui, inkscape source files |

## Clone the whole org

```bash
git clone https://gitlab.com/meygod/religion.git
cd religion
git submodule update --init --recursive
```

## Work across repos

Edit code inside a submodule, commit + push there, then bump the pointer here:

```bash
cd landing && git add -A && git commit -m "..." && git push origin main
cd .. && git add landing && git commit -m "chore: bump landing" && git push origin main
```

See [AGENTS.md](AGENTS.md) for the full org handbook and DM directive.
