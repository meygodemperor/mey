# AGENTS.md — MeyChess

Project context for agents working in `citadel/meychess`. Read this before
touching anything; the global `/mey/AGENTS.md` still applies on top.

## What this is

**MeyChess** is a chess companion appliance for `chesspi` (a Raspberry Pi
with a 3.5" 480×320 touch display). The human plays on a REAL chess set;
the Pi screen is the opponent's voice: the human taps what they moved
(piece → destination), the app validates with python-chess, thinks with
Stockfish, and shows the reply to play on the physical board.

It is an **appliance**, not a website. Laptop-first dev with a true-size
sim harness; on the Pi it runs fullscreen under cage from boot.

```
laptop  uv run pytest                    # controller/engine unit tests
        uv run meychess --simulate       # Kivy @ true 3.5" physical size
        uv run meychess --exact          # Kivy @ raw 480x320 pixels

Pi      cage kiosk -> uv-managed venv python -m meychess (Phase 2, not started)
```

## Map

```
app/
  main.py                  dev shim (== `meychess`)
  meychess/
    cli.py                 entry: sim scaling (--simulate/--exact) + kiosk
    app.py                 Kivy App + ScreenManager, kiosk window setup
    controller.py          HEADLESS game flow — no Kivy imports, unit-tested
    engine.py              Stockfish driver + 5-level difficulty ladder
    state.py               shared status (turn/check/result) + COLORS
    theme.py               palette, fonts, sizes, asset paths (style as data)
    widgets.py             touch tiles, header bar, history strip
    sound.py               preloaded WAV bank (silent no-op if no audio)
    screens/               flow.py (piece/which/file/rank/promote/confirm)
                           meta.py (home/thinking/reply/newgame/gameover)
assets_src/pieces/         vendored cburnett SVGs (GPLv2+, CREDIT.md)
assets/pieces/             rendered PNGs: 48/64/96/128/256 + @2x (committed)
assets/icons/              lucide action icons, same pipeline
fonts/                     bundled TTFs (ChakraPetch/SpaceGrotesk/DejaVuSans)
sounds/                    generated WAVs (tap/capture/check/gameover/yourmove)
scripts/
  render_pieces.py         SVG -> exact-size PNGs (needs inkscape)
  make_sounds.py           numpy -> WAV set (no downloads)
tests/                     test_controller/engine/ui_flow.py, shoot.py (xvfb shots)
pi/                        Phase 2: install.sh, chess-kiosk.sh, deploy.sh
```

## Rules

- **Libraries everywhere, no hand-written chess logic.** Legality,
  disambiguation, SAN, check/mate/draw, undo, PGN all come from
  `python-chess`. Move display strings via `board.san()`, never homebrew.
- **Controller is headless.** `controller.py` and `engine.py` must never
  import Kivy. All game flow unit-tested; the UI is a thin tap layer.
- **Touch targets ≥ 68 px** (1 cm on the 3.5" panel), gaps 12–16 px,
  40 px edge dead-zone. Press feedback ≤ 100 ms + click sound.
- **Reply phrasing** for the physical board: `d7 → d5`, castling adds
  `ALSO move the rook h8 → f8`, en passant adds `ALSO remove the pawn`.
- **Theme as data.** All colors/fonts/sizes live in `theme.py`; screens
  read it, never hardcode pixels or hex.
- **Assets are committed.** The Pi never parses SVG; PNGs are rendered
  at exact sizes by `scripts/render_pieces.py`.
- Piece art: cburnett set (GPLv2+, Colin M.L. Burnett) — see
  `assets_src/CREDIT.md`. Keep the attribution file with the art.

## Stack

- `chess` (python-chess v2.0.0+) — rules, PGN, engine protocol
- Stockfish: `apt install stockfish` (laptop: Ubuntu noble → SF16;
  Pi Trixie → SF17.1). Binary path auto-detected (`/usr/games/stockfish`,
  `/usr/bin/stockfish`).
- Kivy 2.3.2 — touch UI, `KIVY_WINDOW=sdl2`
- Voice: none (on-screen + chimes only, per operator choice)
- Difficulty: Beginner 1350 / Casual 1500 / Club 1800 / Strong 2200 / Max

## Verification

```sh
cd /mey/citadel/meychess
uv sync
uv run pytest -q
uv run meychess --simulate   # true-size window, click through a game
```

Typecheck is the agent's call; run `pytest` after every controller/engine
edit, and eyeball the sim after UI edits. No Playwright; verify layout by
running the sim (screenshots via Kivy `Window.screenshot()` if needed).

## Naming

The `Mey` prefix is law: **MeyChess**, never bare "chess". Package dir
`meychess`, binary `meychess`, config `~/.config/meychess/`.
