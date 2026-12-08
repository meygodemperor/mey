"""Move-entry screens: PieceScreen (every movable piece) -> DestScreen
(all destinations, full screen). Tapping a destination commits at once
and goes straight to calculating the AI move."""

from __future__ import annotations

import chess
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.gridlayout import GridLayout
from kivy.uix.image import Image
from kivy.uix.label import Label
from kivy.uix.screenmanager import Screen
from kivy.uix.scrollview import ScrollView

from ..controller import IllegalTap
from ..state import COLORS, GameStatus
from ..theme import piece_png, square_colors
from ..widgets import Tile, _hex, fill_grid, paper_root, sync_dot_rail

_KIND = {chess.PAWN: "P", chess.KNIGHT: "N", chess.BISHOP: "B",
         chess.ROOK: "R", chess.QUEEN: "Q", chess.KING: "K"}


class FlowScreen(Screen):
    @property
    def ctx(self):
        return self.manager.ctx

    def header(self, title: str, back_target: str) -> BoxLayout:
        """Big back + title + sync dot; content below owns the screen."""
        bar = BoxLayout(orientation="horizontal", spacing=8,
                        size_hint=(1, None), height=66)
        back = BoxLayout(size_hint=(None, None), size=(104, 66))
        back.add_widget(Tile(text="‹", font_size=36,
                             on_tap=lambda: setattr(
                                 self.manager, "current", back_target)))
        bar.add_widget(back)
        bar.add_widget(Label(text=title, font_size=22,
                             font_name="Oswald-Bold",
                             color=_hex(COLORS["text"])[:3] + [1]))
        bar.add_widget(sync_dot_rail())
        return bar


class PieceScreen(FlowScreen):
    """Every movable piece, each with its square. All taps are legal."""

    def on_pre_enter(self):
        self.refresh()

    def pieces(self) -> list[int]:
        return self.ctx.controller.movable_squares()

    def header_bar(self) -> BoxLayout:
        """Undo + title + new-game; this screen is the landing, no back."""
        ctx = self.ctx
        n = ctx.controller.board.ply() // 2 + 1
        side = "White" if ctx.controller.human_color == chess.WHITE else "Black"
        bar = BoxLayout(orientation="horizontal", spacing=8,
                        size_hint=(1, None), height=66)
        undo = BoxLayout(size_hint=(None, None), size=(104, 66))
        undo.add_widget(Tile(text="↩", font_size=38,
                             on_tap=lambda: self.undo()))
        bar.add_widget(undo)
        bar.add_widget(Label(text=f"Move {n} · {side}", font_size=22,
                             font_name="Oswald-Bold",
                             color=_hex(COLORS["text"])[:3] + [1]))
        bar.add_widget(sync_dot_rail())
        new = BoxLayout(size_hint=(None, None), size=(104, 66))
        new.add_widget(Tile(text="+", font_size=40,
                            on_tap=lambda: setattr(
                                self.manager, "current", "newgame")))
        bar.add_widget(new)
        return bar

    def undo(self):
        ctx = self.ctx
        if ctx.reply_auto_advanced and ctx.last_info:
            # First tap after the countdown: show what the AI played; the
            # review page's back performs the takeback.
            ctx.reply_auto_advanced = False
            self.manager.current = "reply-review"
            return
        if ctx.controller.takeback_fullmove():
            ctx.reply_auto_advanced = False
            self.refresh()

    def refresh(self):
        self.clear_widgets()
        ctx = self.ctx
        squares = self.pieces()
        white = ctx.controller.human_color == chess.WHITE

        root = paper_root()
        root.add_widget(self.header_bar())
        # One-shot notices under the header: the restored-game banner and
        # physical-board rewind lines from a takeback.
        notices: list[tuple[str, str]] = []
        if ctx.resumed_notice:
            notices.append((ctx.resumed_notice, COLORS["dim"]))
        if ctx.controller.last_takeback:
            notes = ctx.controller.last_takeback
            ctx.controller.last_takeback = None
            notices.extend((line, COLORS["warn"]) for line in notes)
        for text, color in notices:
            lbl = Label(text=text, font_size=16, font_name="DejaVuSans",
                        color=_hex(color)[:3] + [1],
                        size_hint=(1, None), height=24,
                        halign="center", valign="middle")
            lbl.bind(size=lambda inst, v: setattr(inst, "text_size", (v[0], v[1])))
            root.add_widget(lbl)

        cols = 5
        scroll = ScrollView(do_scroll_x=False, bar_width=0,
                            scroll_timeout=250, scroll_distance=30)
        grid = GridLayout(cols=cols, spacing=8, size_hint_y=None)
        for sq in squares:
            piece = ctx.controller.board.piece_at(sq)
            kind = _KIND[piece.piece_type]
            bg, fg = square_colors(sq)
            tile = Tile(text=chess.square_name(sq).upper(), font_size=20,
                        fg=fg, bg=bg, flex_icon=True,
                        icon=piece_png(white, kind, 256),
                        size_hint=(1, None), height=96,
                        on_tap=lambda s=sq: self.pick(s))
            grid.add_widget(tile)
        rows = max(2, -(-len(squares) // cols))
        grid.height = rows * 96 + (rows - 1) * 8
        fill_grid(grid, cols)
        scroll.add_widget(grid)
        root.add_widget(scroll)
        self.add_widget(root)

    def pick(self, sq: int):
        self.ctx.resumed_notice = None  # first interaction clears the banner
        self.ctx.sel_from = sq
        self.manager.current = "dest"


class DestScreen(FlowScreen):
    """Every legal destination for the picked piece. Full screen."""

    def on_pre_enter(self):
        ctx = self.ctx
        if ctx.sel_from not in ctx.controller.movable_squares():
            self.manager.current = "piece"
            return
        self.refresh()

    def refresh(self):
        self.clear_widgets()
        ctx = self.ctx
        board = ctx.controller.board
        piece = board.piece_at(ctx.sel_from)
        dests = ctx.controller.destinations(ctx.sel_from)

        root = paper_root()
        sq = chess.square_name(ctx.sel_from).upper()
        root.add_widget(self.header(f"{sq} — where to?", "piece"))

        cols = 5
        scroll = ScrollView(do_scroll_x=False, bar_width=0,
                            scroll_timeout=250, scroll_distance=30)
        grid = GridLayout(cols=cols, spacing=8, size_hint_y=None)
        for to_sq in sorted(dests):
            bg, fg = square_colors(to_sq)
            grid.add_widget(Tile(
                text=chess.square_name(to_sq).upper(),
                font_size=22,
                fg=fg, bg=bg,
                size_hint=(1, None), height=60,
                on_tap=lambda d=to_sq: self.pick(d)))
        rows = max(2, -(-len(dests) // cols))
        grid.height = rows * 60 + (rows - 1) * 8
        fill_grid(grid, cols)
        scroll.add_widget(grid)
        root.add_widget(scroll)
        self.add_widget(root)

    def pick(self, to_sq: int):
        ctx = self.ctx
        from_sq = ctx.sel_from
        try:
            if ctx.controller.needs_promotion(from_sq, to_sq):
                # Promotion: choose the piece right here, full screen.
                self.pick_promotion(from_sq, to_sq)
                return
            ctx.controller.propose(from_sq, to_sq)
        except IllegalTap:
            self.manager.current = "piece"
            return
        self.commit_and_go()

    def pick_promotion(self, from_sq: int, to_sq: int):
        self.clear_widgets()
        ctx = self.ctx
        root = paper_root()
        sq = chess.square_name(to_sq).upper()
        root.add_widget(self.header(f"Promote on {sq}?", "dest"))
        grid = GridLayout(cols=4, spacing=8)
        white = ctx.controller.human_color == chess.WHITE
        bg, fg = square_colors(to_sq)
        for p, kind in ((chess.QUEEN, "Q"), (chess.ROOK, "R"),
                        (chess.BISHOP, "B"), (chess.KNIGHT, "N")):
            grid.add_widget(Tile(
                text="", piece=(white, kind), icon_size=56,
                bg=bg, disc=COLORS["white_sq"],
                on_tap=lambda pp=p: self.commit_promotion(from_sq, to_sq, pp)))
        root.add_widget(grid)
        self.add_widget(root)

    def commit_promotion(self, from_sq: int, to_sq: int, promo: int):
        try:
            self.ctx.controller.propose(from_sq, to_sq, promotion=promo)
        except IllegalTap:
            self.manager.current = "piece"
            return
        self.commit_and_go()

    def commit_and_go(self):
        """Commit the proposed move; straight to calculating or gameover."""
        ctx = self.ctx
        try:
            ctx.controller.commit()
        except IllegalTap:
            self.manager.current = "piece"
            return
        ctx.reply_auto_advanced = False  # a newer move outranks the old reply
        status, _ = ctx.controller.status()
        if status in (GameStatus.CHECKMATE, GameStatus.STALEMATE, GameStatus.DRAW):
            ctx.finish_game(human_move=True)
            self.manager.current = "gameover"
        else:
            self.manager.current = "thinking"
