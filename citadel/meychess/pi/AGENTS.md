# AGENTS.md — MeyChess appliance (pi/)

Project context for agents working in `citadel/meychess/pi`. Read this before
touching anything; the global `/mey/AGENTS.md` still applies on top, and the
umbrella map lives in `../AGENTS.md`.

## What this is

**MeyChess** is a chess companion appliance for `chesspi` (a Raspberry Pi
with a 3.5" 480×320 touch display). The human plays on a REAL chess set;
the Pi screen is the opponent's voice: the human taps what they moved
(piece → destination), the app validates with python-chess, thinks with
Stockfish, and shows the reply to play on the physical board.

It is an **appliance, not a website**. Laptop-first dev with a true-size
sim harness; on the Pi it runs fullscreen under bare X from boot. Every
game and move is recorded to a local SQLite archive (offline-first) and
flushed to the shared Supabase monolith in the background — the game flow
never waits on or breaks from the network. The phone companion PWA lives
in `../app` (separate layer, never import between them).

```
laptop  cd citadel/meychess/pi
        uv run pytest                    # controller/engine unit tests
        uv run meychess --simulate       # Kivy @ true 3.5" physical size
        uv run meychess --exact          # Kivy @ raw 480x320 pixels

Pi      ./deploy.sh                     # rsync + install + reboot into kiosk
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
    recorder.py            HEADLESS local SQLite archive — the Pi's truth
    sync.py                HEADLESS Supabase flush thread (queue → monolith)
    state.py               shared status (turn/check/result) + COLORS
    theme.py               palette, fonts, sizes, asset paths (style as data)
    widgets.py             touch tiles, header bar, history strip, sync dot
    screens/               flow.py (piece/dest/promote), meta.py (home/thinking/
                           reply/newgame/gameover)
assets_src/pieces/         vendored cburnett SVGs (GPLv2+, CREDIT.md)
assets/pieces/             rendered PNGs: 48/64/96/128/256 + @2x (committed)
assets/icons/              lucide action icons, same pipeline
fonts/                     bundled TTFs (ChakraPetch/SpaceGrotesk/DejaVuSans)
scripts/
  render_pieces.py         SVG -> exact-size PNGs (needs inkscape)
tests/                     test_controller/engine/recorder/sync/ui_flow.py,
                           shoot.py (xvfb shots)
deploy.sh                  one-command appliance deploy (this directory)
install.sh                 Pi-side setup: apt (stockfish, venv, SDL2, bare X
                           on fbdev) + venv pip + console autologin +
                           .xinitrc kiosk (X on /dev/fb0, no WM, no blanking)
touchtest.py               5-square tap verifier
sync.env(.example)         Supabase flush secrets — gitignored, deploy ships
                           it to ~/.config/meychess/sync.env (mode 600)
```

## Rules

- **Libraries everywhere, no hand-written chess logic.** Legality,
  disambiguation, SAN, check/mate/draw, undo, PGN all come from
  python-chess. Move display strings via `board.san()`, never homebrew.
- **Controller is headless.** `controller.py`, `engine.py`, `recorder.py`
  and `sync.py` must never import Kivy. All game flow unit-tested; the UI
  is a thin tap layer.
- **Offline-first is law.** The SQLite archive is the truth; the flush
  thread converges with Supabase when it can. A network or disk problem
  must never interrupt a game — recorder calls are guarded.
- **Touch targets ≥ 68 px** (1 cm on the 3.5" panel), gaps 12–16 px,
  40 px edge dead-zone. Press feedback ≤ 100 ms, visual only.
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
- Difficulty: Beginner 1350 / Casual 1500 / Club 1800 / Strong 2200 / Max
- Voice/sound: none — on-screen only, no chimes (operator choice)

## Verification

```sh
cd /mey/citadel/meychess/pi
uv run pytest -q
uv run meychess --simulate   # true-size window, click through a game
./deploy.sh                  # sync to chesspi, set up kiosk, reboot
```

Typecheck is the agent's call; run `pytest` after every controller/engine
edit, and eyeball the sim after UI edits. No Playwright; verify layout by
running the sim (screenshots via `tests/shoot.py` under xvfb).

## Naming

The `Mey` prefix is law: **MeyChess**, never bare "chess". Package dir
`meychess`, binary `meychess`, config `~/.config/meychess/`.

## Pi facts (do not re-derive these)

- **chesspi: Raspberry Pi 5**, Pi OS Lite 64-bit (Trixie), user `pi`,
  SSH key auth, `chesspi.local` / DHCP.
- **Display: generic "3.5inch RPi LCD" (Waveshare A-clone, GPIO/SPI)** —
  ILI9486 + XPT2046 touch. Stock image shows white backlight only.
- Driver: `install.sh` drops the compiled `waveshare35a` overlay into
  `/boot/firmware/overlays/` (source: swkim01/waveshare-dtoverlays) and
  sets `dtparam=spi=on` + `dtoverlay=waveshare35a,rotate=90`.
- Result: `/dev/fb1` = fbtft `fb_ili9486`, 480×320 landscape
  (`rotate=90`); `/dev/fb0` = vc4 headless HDMI (unused by the kiosk).
- Xorg runs DIRECTLY on the TFT via fbdev (`99-meychess.conf` pins
  `/dev/fb1`, else fbdev refuses with 2 framebuffers present). Screen is
  exactly 480×320; the app fills it 1:1. No mirror daemon, no xrandr
  modes, no vc4 involvement.
- Touch: `ADS7846 Touchscreen` on `/dev/input/event1`, axes aligned
  in-kernel via `dtoverlay=waveshare35a,rotate=90,swapxy=1,inverty=1`
  (overlay-author recipe). Identity transformation matrix — no userspace
  remap. `touchtest.py` is the 5-square tap verifier.
- Kiosk = console autologin + `.xinitrc` (bare X, no WM, no blanking) +
  app `main.py --kiosk` (fullscreen, no cursor). No compositor, no audio.
- Deploy (`deploy.sh`) reboots: required for dtoverlay/apt changes;
  X-only changes can go live via getty restart instead.
- If the panel ever goes white again: check the overlay line in
  `config.txt` and `dmesg | grep -i -E "ili9486|ads7846|fbtft"`.
