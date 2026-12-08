# MeyChess appliance

Real-board chess companion for `chesspi`. You play on a physical chess
set; the Pi's 3.5" touch screen is your opponent's voice: tap what you
moved, it validates, thinks (Stockfish), and shows its reply to play on
the board. Every game and move is recorded to a local archive first and
synced to the shared Supabase monolith in the background — offline-first,
a network outage never interrupts a game.

## Quick start

```sh
uv sync
uv run pytest -q
uv run meychess --simulate   # true 3.5" physical size on this display
uv run meychess --exact      # raw 480x320 pixels
./deploy.sh                  # ship to chesspi, reboot into the kiosk
```

Needs Stockfish on PATH: `sudo apt install stockfish`.

## Docs

See `AGENTS.md` for the map, rules, and stack. Piece art: cburnett set
(GPLv2+, Colin M.L. Burnett) — attribution in `assets_src/CREDIT.md`.
The phone companion PWA lives in `../app`.
