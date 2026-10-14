# MeyStream — 24/7 live, laptop takeover, Pi manages

**MeyStream** is the live-streaming enterprise of the Mey ecosystem: the laptop
encodes (NVENC, headless OBS → WHIP), the Pi routes (MediaMTX → TV + VPS edge +
Twitch), and this repo holds the stage frontend plus the Python backend that
orchestrates it all.

## Layout

```
meystream/
  stage/     # @meystream/stage — Next.js stage app (MeyGod brand), deploys to Vercel
  backend/   # meystream — Python package (protocol, Crucify title rules, client, server)
  scripts/   # install-client.sh (laptop), install-server.sh (pi + vps targets)
```

## Stage development

```sh
pnpm dev:stream    # next dev --turbopack on :3001
pnpm build:stream  # production build
```

Copy per-app env into `stage/.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=…
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=…
# Playback endpoints (wired in later milestones)
NEXT_PUBLIC_MTX_LAN_URL=http://192.168.2.181:8889
NEXT_PUBLIC_MTX_EDGE_URL=https://live.example.com
NEXT_PUBLIC_TWITCH_CHANNEL=…
# WHEP playback uses the read/playback-only `viewer` MediaMTX user (Basic auth
# is the only scheme MediaMTX WHEP accepts — verified live). This credential is
# public-embed scope by design; publish/API tokens never leave the server.
NEXT_PUBLIC_WHEP_USER=viewer
NEXT_PUBLIC_WHEP_PASS=…
```

## Backend development

```sh
cd backend && python3 -m venv .venv && . .venv/bin/activate
pip install -e '.[dev]'
```

## Conventions

- MeyGod brand (`brand="meygod"`), `Mey*` components only — see `/mey/AGENTS.md`.
- Numeric magic defaults use angel numbers (66, 3330, …); ports, IDs and
  externally-defined values never do.
- No `pkill` anywhere in automation — services stop via systemd/supervision.
