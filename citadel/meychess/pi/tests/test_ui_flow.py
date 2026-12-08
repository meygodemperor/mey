"""UI flow test: walk the tap pipeline headlessly on a virtual display."""

import os

os.environ.setdefault("KIVY_WINDOW", "sdl2")
os.environ.setdefault("SDL_AUDIODRIVER", "dummy")
os.environ["MEYCHESS_ARCHIVE"] = "off"  # UI tests never touch the archive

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
    assert mgr.current == "piece"  # piece select is the landing screen

    piece = mgr.get_screen("piece")
    squares = piece.pieces()
    assert len(squares) == 10  # 8 pawns + 2 knights in the opening
    assert chess.E2 in squares and chess.G1 in squares
    piece.pick(chess.E2)
    settle()
    assert mgr.current == "dest"

    dest = mgr.get_screen("dest")
    e4 = chess.E4
    assert e4 in mgr.ctx.controller.destinations(chess.E2)
    dest.pick(e4)
    settle()
    assert mgr.current == "thinking"  # no confirm step: straight to calculating
    # engine works in a thread; wait up to 20 s for the reply screen
    for _ in range(200):
        settle(1)
        if mgr.current in ("reply", "gameover"):
            break
    assert mgr.current in ("reply", "gameover")
    assert len(mgr.ctx.controller.history_sans()) == 2
    # reply returns to the piece screen, header shows move 2
    go(mgr, "piece")


def test_piece_screen_two_knights(mgr):
    mgr.ctx.controller.new_game()
    go(mgr, "piece")
    piece = mgr.get_screen("piece")
    knights = [sq for sq in piece.pieces()
               if mgr.ctx.controller.board.piece_at(sq).piece_type == chess.KNIGHT]
    assert sorted(knights) == [chess.B1, chess.G1]
    piece.pick(chess.B1)
    settle()
    assert mgr.current == "dest"
    dest = mgr.get_screen("dest")
    assert sorted(mgr.ctx.controller.destinations(chess.B1)) == [chess.A3, chess.C3]
    dest.pick(chess.C3)
    settle()
    assert mgr.current == "thinking"  # committed at once, engine calculating
    assert "Nc3" in mgr.ctx.controller.history_sans()


def test_piece_header_actions(mgr):
    go(mgr, "piece")
    piece = mgr.get_screen("piece")
    # undo with no moves: stays put, no crash
    piece.undo()
    settle()
    assert mgr.current == "piece"


def test_newgame_back_only_before_first_move(mgr):
    from meychess.widgets import Tile

    def has_back(screen):
        return any(isinstance(w, Tile) and w.label is not None
                   and w.label.text == "‹ Back" for w in screen.walk())

    mgr.ctx.controller.new_game()
    go(mgr, "newgame")
    assert has_back(mgr.get_screen("newgame")) is True
    mgr.ctx.controller.board.push_uci("e2e4")
    go(mgr, "piece")  # leave so re-entry rebuilds
    go(mgr, "newgame")
    assert has_back(mgr.get_screen("newgame")) is False
    go(mgr, "piece")  # leave tidy for the fit test


def test_screens_fit_canvas(mgr):
    from meychess.theme import H, W

    ctx = mgr.ctx
    for name in ("piece", "dest", "reply",
                 "newgame", "gameover"):
        if name == "dest":
            ctx.sel_from = next(iter(ctx.controller.movable_squares()))
        if name == "reply":
            ctx.last_info = {"san": "Nf3", "uci": "g1f3", "dest": "f3",
                             "plain": "Knight to f3", "extra": [],
                             "check": False, "mate": False}
        go(mgr, name)
        screen = mgr.get_screen(name)
        for child in screen.walk():
            if _inside_scroll(child, screen):
                continue  # scrollable content is intentionally taller
            if hasattr(child, "height") and child.height > H + 1:
                raise AssertionError(f"{name}: {child} height {child.height} > {H}")
    assert W == 480


def test_sync_dot_on_every_screen(mgr):
    from meychess.widgets import SyncDot

    ctx = mgr.ctx
    for name in ("piece", "dest", "reply", "newgame", "gameover"):
        if name == "dest":
            ctx.sel_from = next(iter(ctx.controller.movable_squares()))
        if name == "reply":
            ctx.last_info = {"san": "Nf3", "uci": "g1f3", "dest": "f3",
                             "plain": "Knight to f3", "extra": [],
                             "check": False, "mate": False}
        go(mgr, name)
        dots = [w for w in mgr.get_screen(name).walk()
                if isinstance(w, SyncDot)]
        assert len(dots) == 1, f"{name}: expected one SyncDot"
        dots[0].refresh("green")
        assert dots[0]._col.a == 1
        dots[0].refresh("off")
        assert dots[0]._col.a == 0
        dots[0].refresh("red")
        assert dots[0]._col.a == 1


def test_sync_dot_on_thinking(mgr):
    from meychess.widgets import SyncDot

    mgr.ctx.controller.new_game()
    go(mgr, "piece")
    mgr.get_screen("piece").pick(chess.E2)
    settle()
    assert mgr.current == "dest"
    mgr.get_screen("dest").pick(chess.E4)
    settle()
    assert mgr.current == "thinking"
    dots = [w for w in mgr.get_screen("thinking").walk()
            if isinstance(w, SyncDot)]
    assert len(dots) == 1


def test_review_after_timer_then_takeback(mgr):
    ctx = mgr.ctx
    ctx.controller.new_game()
    # the engine replied and the countdown auto-advanced
    ctx.controller.propose(chess.E2, chess.E4)
    ctx.controller.commit()
    ctx.controller.apply_engine_move(chess.Move.from_uci("e7e5"))
    ctx.last_info = {"san": "e5", "uci": "e7e5", "dest": "e5",
                     "plain": "Pawn to e5", "extra": [],
                     "check": False, "mate": False}
    ctx.reply_auto_advanced = True
    go(mgr, "piece")
    plies_before = len(ctx.controller.board.move_stack)
    mgr.get_screen("piece").undo()
    settle()
    assert mgr.current == "reply-review"  # first back: show the AI's move
    mgr.get_screen("reply-review").tap_back()
    settle()
    assert mgr.current == "piece"
    assert len(ctx.controller.board.move_stack) == plies_before - 2  # the pair
    assert ctx.reply_auto_advanced is False


def test_tile_slop_drag_is_never_a_click(mgr):
    from meychess.widgets import Tile

    fired = []
    tile = Tile(text="X", on_tap=lambda: fired.append(1))
    tile.size = (100, 60)
    tile.pos = (0, 0)

    class FakeTouch:
        def __init__(self, x, y):
            self.x, self.y = x, y
            self.pos = (x, y)
            self.grab_current = None
            self.is_mouse_scrolling = False
            self.ud = {}

        def grab(self, widget):
            self.grab_current = widget
            self.ud[widget] = True

        def ungrab(self, widget):
            self.grab_current = None

    # A drag is a scroll, never a click: same touch moves 40px+ then lifts.
    t = FakeTouch(50, 30)
    tile.on_touch_down(t)
    t.x, t.y, t.pos = 90, 70, (90, 70)
    tile.on_touch_up(t)
    assert fired == []

    # A tap — finger stayed put — fires exactly once.
    t2 = FakeTouch(50, 30)
    tile.on_touch_down(t2)
    t2.x, t2.y, t2.pos = 52, 31, (52, 31)
    tile.on_touch_up(t2)
    assert fired == [1]


def _inside_scroll(widget, root) -> bool:
    from kivy.uix.scrollview import ScrollView

    node = widget
    while node is not None and node is not root:
        if isinstance(node, ScrollView):
            return True
        node = node.parent
    return False
