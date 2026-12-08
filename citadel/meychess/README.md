# MeyChess

Real-board chess companion for `chesspi`, plus a phone companion PWA —
one brand, two layers, one shared archive.

## `pi/` — the appliance

You play on a physical chess set; the Pi's 3.5" touch screen is your
opponent's voice: tap what you moved, it validates, thinks (Stockfish),
and shows its reply to play on the board. Every game and move is recorded
locally first (offline-first) and synced to the shared Supabase archive
in the background — a network outage never interrupts a game.

```sh
cd pi
uv sync
uv run pytest -q
uv run meychess --simulate   # true 3.5" physical size on this display
./deploy.sh                 # ship to chesspi, reboot into the kiosk
```

Needs Stockfish on PATH: `sudo apt install stockfish`.

## `app/` — the phone PWA

The MeyMatrix-built companion: live board mirroring the Pi game in real
time, the full game archive, move-by-move analysis, play on the phone,
and a progress dashboard. Installable, offline-capable, sun-voiced
Mey chrome. Deploys to Vercel as `meychess.meyempire.com`.

## Docs

- `AGENTS.md` — the two-layer map
- `pi/AGENTS.md` — appliance rules, stack, Pi facts
- Piece art: cburnett set (GPLv2+, Colin M.L. Burnett) — attribution in
  `pi/assets_src/CREDIT.md`
