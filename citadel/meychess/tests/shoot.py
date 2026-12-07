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
sys.argv = [sys.argv[0]]

import chess  # noqa: E402
from kivy.clock import Clock  # noqa: E402
from kivy.core.window import Window  # noqa: E402

Window.size = (480, 320)

from meychess.app import MeyChessApp  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else "/mey/abyss/opencode/meychess-shots"


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    app = MeyChessApp()
    counter = [1]

    def mgr():
        return app.manager

    def shoot(name: str):
        m = mgr()
        m.get_screen(name).export_to_png(
            os.path.join(OUT, f"{counter[0]:02d}-{name}.png"))
        print("shot", name, flush=True)
        counter[0] += 1

    def nav(name: str, setup=None):
        if setup is not None:
            setup()
        mgr().current = name

    steps: list[tuple[float, object]] = []

    def at(t: float, fn):
        steps.append((t, fn))

    def setup_pawn_file():
        ctx = app.manager.ctx
        ctx.sel_type = chess.PAWN
        ctx.sel_from = chess.E2

    def setup_pawn_rank():
        app.manager.ctx.sel_file = 4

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

    at(0.5, lambda: shoot("home"))
    at(1.0, lambda: nav("newgame"))
    at(1.6, lambda: shoot("newgame"))
    at(2.1, lambda: nav("piece"))
    at(2.7, lambda: shoot("piece"))
    at(3.2, lambda: nav("file", setup_pawn_file))
    at(3.8, lambda: shoot("file"))
    at(4.3, lambda: nav("rank", setup_pawn_rank))
    at(4.9, lambda: shoot("rank"))
    at(5.4, lambda: nav("confirm", setup_confirm))
    at(6.0, lambda: shoot("confirm"))
    at(6.5, lambda: nav("reply", setup_reply))
    at(7.1, lambda: shoot("reply"))
    at(7.6, lambda: nav("home"))
    at(8.2, lambda: shoot("home"))
    at(8.7, lambda: nav("gameover", setup_mate))
    at(9.3, lambda: shoot("gameover"))
    at(9.8, lambda: app.stop())

    for t, fn in steps:
        Clock.schedule_once(lambda _dt, f=fn: f(), t)
    app.run()
    print("done")


if __name__ == "__main__":
    raise SystemExit(main())
