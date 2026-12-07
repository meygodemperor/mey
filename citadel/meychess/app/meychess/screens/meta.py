"""Home, thinking, reply, new-game and game-over screens."""

from __future__ import annotations

import os
import threading

import chess
from kivy.clock import Clock
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.gridlayout import GridLayout
from kivy.uix.image import Image
from kivy.uix.label import Label
from kivy.uix.screenmanager import Screen
from kivy.uix.widget import Widget

from ..engine import LEVELS
from ..state import COLORS, GameStatus
from ..theme import icon_png, piece_png
from ..widgets import _hex

_KIND = {chess.PAWN: "P", chess.KNIGHT: "N", chess.BISHOP: "B",
         chess.ROOK: "R", chess.QUEEN: "Q", chess.KING: "K"}


class MetaScreen(Screen):
    @property
    def ctx(self):
        return self.manager.ctx

    def tap(self, fn):
        fn()


class ThinkingScreen(MetaScreen):
    _pulse = 0

    def on_pre_enter(self):
        self.clear_widgets()
        from ..widgets import Tile

        root = BoxLayout(orientation="vertical", padding=40, spacing=8)
        self.dots = Label(text="MeyChess is thinking", font_size=26,
                          font_name="ChakraPetch",
                          color=_hex(COLORS["text"])[:3] + [1])
        root.add_widget(self.dots)
        self.sub = Label(text=f"Level: {self.ctx.level}", font_size=18,
                         font_name="SpaceGrotesk",
                         color=_hex(COLORS["dim"])[:3] + [1])
        root.add_widget(self.sub)
        bar = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=58)
        bar.add_widget(Tile(text="‹ Back", font_size=22,
                            on_tap=lambda: self.tap_back()))
        root.add_widget(bar)
        self.add_widget(root)
        self._pulse = 0
        self._cancelled = False
        self._tick_ev = Clock.schedule_interval(self._tick, 0.4)
        threading.Thread(target=self._work, daemon=True).start()

    def on_pre_leave(self):
        self._cancelled = True
        ev = getattr(self, "_tick_ev", None)
        if ev is not None:
            ev.cancel()

    def tap_back(self):
        # Human move is committed but engine hasn't replied: pop just
        # our move and re-pick the destination.
        self._cancelled = True
        self.ctx.controller.takeback_fullmove()
        self.manager.current = "dest"

    def _tick(self, _dt):
        self._pulse = (self._pulse + 1) % 4
        self.dots.text = "MeyChess is thinking" + "." * self._pulse

    def _work(self):
        from ..engine import Engine

        ctx = self.manager.ctx
        try:
            with Engine() as eng:
                move = eng.reply(ctx.controller.board, ctx.level)
            Clock.schedule_once(lambda _dt: self._done(move), 0)
        except Exception as exc:  # engine missing etc: show, don't hang
            Clock.schedule_once(lambda _dt: self._failed(exc), 0)

    def _done(self, move):
        if getattr(self, "_cancelled", False):
            return
        self._tick_ev.cancel()
        ctx = self.ctx
        info = ctx.controller.apply_engine_move(move)
        ctx.last_info = info
        status, _ = ctx.controller.status()
        if status in (GameStatus.CHECKMATE, GameStatus.STALEMATE, GameStatus.DRAW):
            ctx.finish_game(human_move=False)
            self.manager.current = "gameover"
        else:
            self.manager.current = "reply"

    def _failed(self, exc):
        if getattr(self, "_cancelled", False):
            return
        self._tick_ev.cancel()
        self.sub.text = f"Engine error: {exc}"
        self.sub.color = _hex(COLORS["bad"])[:3] + [1]


class ReplyScreen(MetaScreen):
    def on_pre_enter(self):
        self.clear_widgets()
        ctx = self.ctx
        info = ctx.last_info or {}
        engine_white = not (ctx.controller.human_color == chess.WHITE)
        # piece kind from SAN is unreliable; recover from UCI from-square color
        # via the glyph's board: use dest piece on the pushed board.
        import chess as _ch

        to_sq = _ch.parse_square(info.get("dest", "e4"))
        piece = ctx.controller.board.piece_at(to_sq)
        kind = _KIND[piece.piece_type] if piece else "P"

        from ..widgets import Tile, hero_card, CountdownRing

        root = hero_card("MEYCHESS PLAYS", piece_png(engine_white, kind, 256),
                         info.get("san", "?"), info.get("plain", ""))
        for line in info.get("extra", []):
            root.add_widget(Label(text="⚠ " + line, font_size=16,
                                  font_name="DejaVuSans",
                                  color=_hex(COLORS["warn"])[:3] + [1],
                                  size_hint=(1, None), height=24))
        top = BoxLayout(orientation="horizontal", spacing=8,
                        size_hint=(1, None), height=66)
        back = BoxLayout(size_hint=(None, None), size=(104, 66))
        back.add_widget(Tile(text="‹", font_size=36,
                             on_tap=lambda: self.tap_back()))
        top.add_widget(back)
        top.add_widget(Widget())  # spacer: back stays top-left like headers
        ring = CountdownRing(duration=10.0, size_px=60,
                             on_done=lambda: self._auto_next())
        top.add_widget(ring)
        root.add_widget(top, index=len(root.children))
        self.add_widget(root)
        self._ring = ring
        ring.start()

    def on_pre_leave(self):
        ring = getattr(self, "_ring", None)
        if ring is not None:
            ring.stop()
            self._ring = None

    def _auto_next(self):
        self.manager.current = "piece"

    def tap_back(self):
        # Undo the full move (engine reply + our move) and re-enter.
        self.ctx.controller.takeback_fullmove()
        self.manager.current = "piece"


class NewGameScreen(MetaScreen):
    def on_pre_enter(self):
        self.clear_widgets()
        from ..widgets import Tile

        ctx = self.ctx
        root = BoxLayout(orientation="vertical", padding=10, spacing=7)
        root.add_widget(Label(text="New game — play as?", font_size=20,
                              font_name="ChakraPetch",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=26))
        sides = BoxLayout(orientation="horizontal", spacing=12,
                          size_hint=(1, None), height=72)
        for white, name in ((True, "White"), (False, "Black")):
            sel = ctx.pending_side == white
            sides.add_widget(Tile(
                text=name, piece=(white, "K"), icon_size=44, font_size=19,
                bg=COLORS["accent"] if sel else COLORS["panel_hi"],
                on_tap=lambda w=white: self.tap(lambda: self.set_side(w))))
        root.add_widget(sides)
        root.add_widget(Label(text=f"Difficulty — {ctx.pending_level}",
                              font_size=20,
                              font_name="ChakraPetch",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=26))
        grid = GridLayout(cols=5, spacing=8, size_hint=(1, None), height=48)
        for i, name in enumerate(LEVELS, start=1):
            sel = ctx.pending_level == name
            grid.add_widget(Tile(
                text=str(i), font_size=20,
                bg=COLORS["accent"] if sel else COLORS["panel_hi"],
                on_tap=lambda n=name: self.tap(lambda: self.set_level(n))))
        root.add_widget(grid)
        bar = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=52)
        if not ctx.controller.board.move_stack:
            bar.add_widget(Tile(text="‹ Back", font_size=19,
                                on_tap=lambda: self.tap(lambda: setattr(
                                    self.manager, "current", "piece"))))
        bar.add_widget(Tile(text="Start ▶", font_size=21, bg=COLORS["accent"],
                            on_tap=lambda: self.tap(self.start)))
        root.add_widget(bar)
        self.add_widget(root)

    def set_side(self, white: bool):
        self.ctx.pending_side = white
        self.on_pre_enter()

    def set_level(self, name: str):
        self.ctx.pending_level = name
        self.on_pre_enter()

    def start(self):
        ctx = self.ctx
        ctx.controller.new_game(
            human_color=chess.WHITE if ctx.pending_side else chess.BLACK)
        ctx.level = ctx.pending_level
        if ctx.controller.human_color == chess.BLACK:
            self.manager.current = "thinking"  # engine opens
        else:
            self.manager.current = "piece"


class GameOverScreen(MetaScreen):
    TITLES = {
        GameStatus.CHECKMATE: "Checkmate",
        GameStatus.STALEMATE: "Stalemate",
        GameStatus.DRAW: "Draw",
    }

    def on_pre_enter(self):
        self.clear_widgets()
        from ..widgets import Tile

        ctx = self.ctx
        status, result = ctx.controller.status()
        title = self.TITLES.get(status, "Game over")
        if status == GameStatus.CHECKMATE:
            winner_white = result == "1-0"
            human_won = winner_white == (ctx.controller.human_color == chess.WHITE)
            line = "You win! ♔" if human_won else "MeyChess wins."
        elif status == GameStatus.STALEMATE:
            line = "No legal moves — draw."
        else:
            line = "Draw."
        root = BoxLayout(orientation="vertical", padding=10, spacing=7)
        top = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=60)
        top.add_widget(Image(source=icon_png("trophy", 48),
                             size_hint=(None, None), size=(48, 48)))
        top.add_widget(Label(text=f"{title}  {result or ''}", font_size=30,
                             font_name="ChakraPetch",
                             color=_hex(COLORS["accent_soft"])[:3] + [1]))
        root.add_widget(top)
        root.add_widget(Label(text=line, font_size=20,
                              font_name="DejaVuSans",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=28))
        root.add_widget(Label(text=f"PGN: {os.path.basename(ctx.last_pgn or '—')}",
                              font_size=13, font_name="SpaceGrotesk",
                              color=_hex(COLORS["dim"])[:3] + [1],
                              size_hint=(1, None), height=20))
        bar = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=56)
        bar.add_widget(Tile(text="Rematch", font_size=21, bg=COLORS["accent"],
                            on_tap=lambda: self.tap(self.rematch)))
        bar.add_widget(Tile(text="New game", font_size=19,
                            on_tap=lambda: self.tap(lambda: setattr(
                                self.manager, "current", "newgame"))))
        root.add_widget(bar)
        self.add_widget(root)

    def rematch(self):
        ctx = self.ctx
        ctx.controller.new_game(human_color=ctx.controller.human_color)
        if ctx.controller.human_color == chess.BLACK:
            self.manager.current = "thinking"
        else:
            self.manager.current = "piece"
