"""UI flow test: walk the tap pipeline headlessly on a virtual display."""

import os

os.environ.setdefault("KIVY_WINDOW", "sdl2")
os.environ.setdefault("SDL_AUDIODRIVER", "dummy")

import chess
import pytest
from kivy.base import EventLoop
from kivy.clock import Clock

from meychess.app import MeyChessApp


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

    go(mgr, "move")
    move = mgr.get_screen("move")
    moves = move.moves_for(chess.PAWN)
    assert len(moves) == 16  # 8 pawns x e3/e4-style pushes
    e4 = next(m for m in moves
              if m.from_square == chess.E2 and m.to_square == chess.E4)
    move.pick_type(chess.PAWN)
    move.pick_move(e4)
    settle()
    assert mgr.current == "confirm"
    assert mgr.ctx.controller.pending is not None
    mgr.get_screen("confirm").tap_commit()
    settle()
    assert mgr.current == "thinking"
    # engine works in a thread; wait up to 20 s for the reply screen
    for _ in range(200):
        settle(1)
        if mgr.current in ("reply", "gameover"):
            break
    assert mgr.current in ("reply", "gameover")
    assert len(mgr.ctx.controller.history_sans()) == 2
    go(mgr, "home")


def test_move_screen_lists_all_types(mgr):
    mgr.ctx.controller.new_game()
    go(mgr, "move")
    move = mgr.get_screen("move")
    # knights have 4 moves in the opening, queen has none
    knights = move.moves_for(chess.KNIGHT)
    assert len(knights) == 4
    assert move.moves_for(chess.QUEEN) == []
    # picking a disabled type is a UI no-op (tiles carry no tap)
    move.pick_type(chess.KNIGHT)
    assert mgr.ctx.sel_type == chess.KNIGHT


def test_screens_fit_canvas(mgr):
    from meychess.theme import H, W

    ctx = mgr.ctx
    for name in ("home", "move", "confirm", "reply", "newgame", "gameover"):
        if name == "confirm":
            mv = next(iter(ctx.controller.board.legal_moves))
            ctx.controller.propose(mv.from_square, mv.to_square)
        if name == "reply":
            ctx.last_info = {"san": "Nf3", "uci": "g1f3", "dest": "f3",
                             "plain": "Knight to f3", "extra": [],
                             "check": False, "mate": False}
        go(mgr, name)
        screen = mgr.get_screen(name)
        for child in screen.walk():
            if hasattr(child, "height") and child.height > H + 1:
                raise AssertionError(f"{name}: {child} height {child.height} > {H}")
    assert W == 480
