#!/usr/bin/env python3
"""Walk every screen and export PNGs for visual review.

Run: xvfb-run -a uv run python tests/shoot.py [outdir]
Runs the REAL app loop on a virtual display; screenshots on a timer.
Never touches the user's desktop.
"""

import os
import sys

os.environ["KIVY_WINDOW"] = "sdl2"
os.environ["KIVY_NO_ARGS"] = "1"
os.environ.setdefault("SDL_AUDIODRIVER", "dummy")

import chess  # noqa: E402
from kivy.config import Config  # noqa: E402

Config.set("graphics", "multisamples", "4")
from kivy.clock import Clock  # noqa: E402
from kivy.core.window import Window  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else "/mey/abyss/opencode/meychess-shots"
# Truncate AFTER reading OUT: keep Kivy from eating our outdir arg.
sys.argv = [sys.argv[0]]

Window.size = (480, 320)
_geom = os.environ.get("MEYCHESS_GEOM", "")
if "x" in _geom:
    try:
        _gw, _gh = _geom.lower().split("x")
        Window.size = (int(_gw), int(_gh))
    except ValueError:
        pass

from meychess.app import MeyChessApp  # noqa: E402


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    app = MeyChessApp()
    counter = [1]

    def mgr():
        return app.manager

    def shoot(name: str):
        m = mgr()
        m.get_screen(name)
        # Real window capture (not widget export): this is the actual
        # framebuffer including multisample anti-aliasing, so the shots
        # show the smoothing the TFT shows.
        from kivy.core.window import Window as _W

        _W.screenshot(os.path.join(OUT, f"{counter[0]:02d}-{name}.png"))
        print("shot", name, flush=True)
        counter[0] += 1

    def nav(name: str, setup=None):
        if setup is not None:
            setup()
        mgr().current = name

    steps: list[tuple[float, object]] = []

    def at(t: float, fn):
        steps.append((t, fn))

    def setup_dest():
        app.manager.ctx.sel_from = chess.B1

    def setup_confirm():
        app.manager.ctx.controller.propose(chess.E2, chess.E4)

    def setup_reply():
        ctx = app.manager.ctx
        ctx.controller.new_game()
        for uci in ("e2e4", "e7e5", "g1f3", "d7d5"):
            mv = ctx.controller.board.find_move(
                chess.parse_square(uci[:2]), chess.parse_square(uci[2:]))
            if ctx.controller.board.turn == chess.BLACK:
                ctx.last_info = ctx.controller.apply_engine_move(mv)
            else:
                ctx.controller.board.push(mv)

    def setup_mate():
        ctx = app.manager.ctx
        ctx.controller.new_game(human_color=chess.BLACK)
        for uci in ("f2f3", "e7e5", "g2g4"):
            ctx.controller.board.push_uci(uci)
        mv = ctx.controller.board.find_move(chess.D8, chess.H4)
        ctx.controller.apply_engine_move(mv)
        ctx.finish_game(human_move=False)

    at(1.1, lambda: shoot("piece"))
    at(1.6, lambda: nav("newgame"))
    at(2.2, lambda: shoot("newgame"))
    at(2.7, lambda: nav("dest", setup_dest))
    at(3.3, lambda: shoot("dest"))
    at(3.8, lambda: nav("reply", setup_reply))
    at(5.3, lambda: shoot("reply"))
    at(5.6, lambda: nav("gameover", setup_mate))
    at(6.2, lambda: shoot("gameover"))
    at(6.7, lambda: app.stop())

    for t, fn in steps:
        Clock.schedule_once(lambda _dt, f=fn: f(), t)
    app.run()
    print("done")


if __name__ == "__main__":
    raise SystemExit(main())
