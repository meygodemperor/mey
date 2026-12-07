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

from ..controller import PIECE_NAME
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
        self.ctx.sounds.play("tap")
        fn()


class HomeScreen(MetaScreen):
    def on_pre_enter(self):
        self.clear_widgets()
        from ..widgets import HeaderBar, HistoryStrip, Tile

        ctx = self.ctx
        root = BoxLayout(orientation="vertical", spacing=6)
        bar = HeaderBar()
        status, _ = ctx.controller.status()
        side = "White" if ctx.controller.human_color == chess.WHITE else "Black"
        if status == GameStatus.CHECK:
            bar.chip.text = "Check!"
            bar.chip.color = _hex(COLORS["warn"])[:3] + [1]
        else:
            bar.chip.text = f"Your move • {side}"
            bar.chip.color = _hex(COLORS["text"])[:3] + [1]
        root.add_widget(bar)

        move_btn = Tile(text="MAKE YOUR MOVE", font_size=30,
                        bg=COLORS["accent"], size_hint=(1, None), height=110,
                        on_tap=lambda: self.tap(lambda: setattr(
                            self.manager, "current", "piece")))
        wrap = BoxLayout(orientation="horizontal", padding=[40, 4, 40, 4])
        wrap.add_widget(move_btn)
        root.add_widget(wrap)

        row = BoxLayout(orientation="horizontal", spacing=12, padding=[40, 0, 40, 0],
                        size_hint=(1, None), height=52)
        row.add_widget(Tile(text="Undo", icon=icon_png("undo-2", 32),
                            font_size=18, icon_size=32,
                            on_tap=lambda: self.tap(self.undo)))
        row.add_widget(Tile(text="New", icon=icon_png("plus", 32),
                            font_size=18, icon_size=32,
                            on_tap=lambda: self.tap(lambda: setattr(
                                self.manager, "current", "newgame"))))
        root.add_widget(row)

        hist = HistoryStrip()
        hist.show(ctx.controller.history_sans())
        root.add_widget(hist)
        self.add_widget(root)

    def undo(self):
        if self.ctx.controller.takeback_fullmove():
            self.on_pre_enter()
        else:
            self.ctx.sounds.play("tap")


class ThinkingScreen(MetaScreen):
    _pulse = 0

    def on_pre_enter(self):
        self.clear_widgets()
        root = BoxLayout(orientation="vertical", padding=40, spacing=8)
        self.dots = Label(text="MeyChess is thinking", font_size=26,
                          font_name="ChakraPetch",
                          color=_hex(COLORS["text"])[:3] + [1])
        root.add_widget(self.dots)
        self.sub = Label(text=f"Level: {self.ctx.level}", font_size=18,
                         font_name="SpaceGrotesk",
                         color=_hex(COLORS["dim"])[:3] + [1])
        root.add_widget(self.sub)
        self.add_widget(root)
        self._pulse = 0
        self._tick_ev = Clock.schedule_interval(self._tick, 0.4)
        threading.Thread(target=self._work, daemon=True).start()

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
        self._tick_ev.cancel()
        ctx = self.ctx
        capture = ctx.controller.board.is_capture(move)
        mate = ctx.controller.board.gives_checkmate(move)
        check = ctx.controller.board.gives_check(move)
        info = ctx.controller.apply_engine_move(move)
        ctx.last_info = info
        if capture:
            ctx.sounds.play("capture")
        if mate or check:
            ctx.sounds.play("check")
        status, _ = ctx.controller.status()
        if status in (GameStatus.CHECKMATE, GameStatus.STALEMATE, GameStatus.DRAW):
            ctx.finish_game(human_move=False)
            ctx.sounds.play("gameover")
            self.manager.current = "gameover"
        else:
            ctx.sounds.play("yourmove")
            self.manager.current = "reply"

    def _failed(self, exc):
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

        from ..widgets import Medallion

        root = BoxLayout(orientation="vertical", padding=10, spacing=6)
        root.add_widget(Label(text="MEYCHESS PLAYS", font_size=14,
                              font_name="SpaceGrotesk",
                              color=_hex(COLORS["dim"])[:3] + [1],
                              size_hint=(1, None), height=20))
        mid = BoxLayout(orientation="horizontal", spacing=10,
                        size_hint=(1, None), height=112)
        mid.add_widget(Medallion(piece_png(engine_white, kind, 256),
                                 size=104))
        mid.add_widget(Label(text=info.get("san", "?"), font_size=58,
                             font_name="ChakraPetch",
                             color=_hex(COLORS["accent_soft"])[:3] + [1]))
        root.add_widget(mid)
        root.add_widget(Label(text=info.get("plain", ""), font_size=20,
                              font_name="SpaceGrotesk",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=28))
        for line in info.get("extra", []):
            root.add_widget(Label(text="⚠ " + line, font_size=17,
                                  font_name="DejaVuSans",
                                  color=_hex(COLORS["warn"])[:3] + [1],
                                  size_hint=(1, None), height=24))
        from ..widgets import Tile

        played = Tile(text="PLAYED IT ✓", font_size=24, bg=COLORS["accent"],
                      size_hint=(1, None), height=58,
                      on_tap=lambda: self.tap(lambda: setattr(
                          self.manager, "current", "home")))
        wrap = BoxLayout(orientation="horizontal", padding=[40, 0, 40, 0])
        wrap.add_widget(played)
        root.add_widget(wrap)
        self.add_widget(root)


class NewGameScreen(MetaScreen):
    def on_pre_enter(self):
        self.clear_widgets()
        from ..widgets import Tile

        ctx = self.ctx
        root = BoxLayout(orientation="vertical", padding=12, spacing=8)
        root.add_widget(Label(text="New game — play as?", font_size=22,
                              font_name="ChakraPetch",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=30))
        sides = BoxLayout(orientation="horizontal", spacing=12,
                          size_hint=(1, None), height=84)
        for white, name in ((True, "White"), (False, "Black")):
            sel = ctx.pending_side == white
            sides.add_widget(Tile(
                text=name, piece=(white, "K"), icon_size=48, font_size=20,
                bg=COLORS["accent"] if sel else COLORS["panel_hi"],
                on_tap=lambda w=white: self.tap(lambda: self.set_side(w))))
        root.add_widget(sides)
        root.add_widget(Label(text="Difficulty", font_size=22,
                              font_name="ChakraPetch",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=30))
        grid = GridLayout(cols=5, spacing=8, size_hint=(1, None), height=56)
        for name in LEVELS:
            sel = ctx.pending_level == name
            short = {"Beginner": "BEG", "Casual": "CSL", "Club": "CLB",
                     "Strong": "STR", "Max": "MAX"}[name]
            grid.add_widget(Tile(
                text=short, font_size=18,
                bg=COLORS["accent"] if sel else COLORS["panel_hi"],
                on_tap=lambda n=name: self.tap(lambda: self.set_level(n))))
        root.add_widget(grid)
        bar = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=56)
        bar.add_widget(Tile(text="‹ Back", font_size=20,
                            on_tap=lambda: self.tap(lambda: setattr(
                                self.manager, "current", "home"))))
        bar.add_widget(Tile(text="Start ▶", font_size=22, bg=COLORS["accent"],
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
            self.manager.current = "home"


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
        root = BoxLayout(orientation="vertical", padding=12, spacing=8)
        top = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=64)
        top.add_widget(Image(source=icon_png("trophy", 48),
                             size_hint=(None, None), size=(48, 48)))
        top.add_widget(Label(text=f"{title}  {result or ''}", font_size=32,
                             font_name="ChakraPetch",
                             color=_hex(COLORS["accent_soft"])[:3] + [1]))
        root.add_widget(top)
        root.add_widget(Label(text=line, font_size=22,
                              font_name="DejaVuSans",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=30))
        root.add_widget(Label(text=f"PGN: {os.path.basename(ctx.last_pgn or '—')}",
                              font_size=13, font_name="SpaceGrotesk",
                              color=_hex(COLORS["dim"])[:3] + [1],
                              size_hint=(1, None), height=22))
        bar = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=60)
        bar.add_widget(Tile(text="Rematch", font_size=22, bg=COLORS["accent"],
                            on_tap=lambda: self.tap(self.rematch)))
        bar.add_widget(Tile(text="New game", font_size=20,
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
            self.manager.current = "home"
