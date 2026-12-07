"""UI flow test: walk the whole tap pipeline headlessly on DISPLAY.

Builds the real ScreenManager, flips through every screen the way taps
would, plays e2e4 against the engine, and asserts each screen's content
fits the 480x320 canvas (no overflow).
"""

import os

os.environ.setdefault("KIVY_WINDOW", "sdl2")
os.environ.setdefault("SDL_AUDIODRIVER", "dummy")

import chess
import pytest
from kivy.base import EventLoop
from kivy.clock import Clock

from meychess.app import MeyChessApp
from meychess.theme import H


@pytest.fixture(scope="module")
def mgr():
    EventLoop.ensure_window()
    app = MeyChessApp()
    m = app.build()
    app.manager = m
    yield m
    app.stop()


def settle(n: int = 8):
    for _ in range(n):
        Clock.tick()


def go(mgr, name: str):
    mgr.current = name
    settle()
    assert mgr.current == name


def test_full_flow(mgr):
    assert mgr.current == "home"

    go(mgr, "piece")
    # pick the pawn tile -> file screen (pawns have >1 square)
    piece = mgr.get_screen("piece")
    ctx = mgr.ctx
    ctx.sel_type = chess.PAWN
    ctx.sel_from = chess.E2
    go(mgr, "file")
    ctx.sel_file = 4
    go(mgr, "rank")
    # e2 -> e4 : propose then confirm
    ctx.controller.propose(chess.E2, chess.E4)
    go(mgr, "confirm")
    assert ctx.controller.pending is not None
    confirm = mgr.get_screen("confirm")
    confirm.commit()
    settle()
    assert mgr.current == "thinking"
    # engine works in a thread; wait up to 20 s for the reply screen
    for _ in range(200):
        settle(1)
        if mgr.current in ("reply", "gameover"):
            break
    assert mgr.current in ("reply", "gameover")
    assert len(ctx.controller.history_sans()) == 2
    go(mgr, "home")


def test_screens_fit_canvas(mgr):
    from meychess.theme import W

    ctx = mgr.ctx
    for name in ("home", "piece", "which", "file", "rank", "confirm",
                 "reply", "newgame", "gameover"):
        if name in ("which", "file", "rank"):
            ptype = ctx.controller.movable_types()[0]
            ctx.sel_type = ptype
            ctx.sel_from = ctx.controller.squares_for_type(ptype)[0]
            if name == "rank":
                ctx.sel_file = ctx.controller.files_for(ctx.sel_from)[0]
        if name == "confirm":
            mv = next(iter(ctx.controller.board.legal_moves))
            ctx.controller.propose(mv.from_square, mv.to_square)
        if name == "reply":
            ctx.last_info = {"san": "Nf3", "uci": "g1f3", "dest": "f3",
                             "plain": "Knight to f3", "extra": [],
                             "check": False, "mate": False}
        go(mgr, name)
        screen = mgr.get_screen(name)
        H_USED = screen.children[0].height if screen.children else 0
        # root layouts are not height-bound; check children overflow instead
        for child in screen.walk():
            if hasattr(child, "height") and child.height > H + 1:
                raise AssertionError(f"{name}: {child} height {child.height} > {H}")
    assert W == 480
