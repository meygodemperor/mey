"""Move-flow screens: piece -> which -> file -> rank -> promote -> confirm."""

from __future__ import annotations

import chess
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.gridlayout import GridLayout
from kivy.uix.label import Label
from kivy.uix.screenmanager import Screen

from ..controller import PIECE_NAME
from ..state import COLORS
from ..theme import TILE_GAP, icon_png, piece_png
from ..widgets import _hex

_KIND = {chess.PAWN: "P", chess.KNIGHT: "N", chess.BISHOP: "B",
         chess.ROOK: "R", chess.QUEEN: "Q", chess.KING: "K"}


class FlowScreen(Screen):
    @property
    def ctx(self):
        return self.manager.ctx

    def tap(self, fn):
        self.ctx.sounds.play("tap")
        fn()

    def back_tile(self, target: str):
        from ..widgets import Tile

        return Tile(text="‹ Back", icon=icon_png("chevron-left", 32),
                    font_size=18, icon_size=28, on_tap=lambda: self.tap(
                        lambda: setattr(self.manager, "current", target)))


class PieceScreen(FlowScreen):
    def on_pre_enter(self):
        self.clear_widgets()
        ctx = self.ctx
        root = BoxLayout(orientation="vertical", padding=10, spacing=8)
        root.add_widget(Label(text="What did you move?", font_size=22,
                              font_name="ChakraPetch",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=32))
        grid = GridLayout(cols=3, spacing=10)
        from ..widgets import Tile

        white = ctx.controller.human_color == chess.WHITE
        for ptype in ctx.controller.movable_types():
            tile = Tile(text=PIECE_NAME[ptype],
                        piece=(white, _KIND[ptype]),
                        font_size=17, icon_size=64,
                        on_tap=lambda p=ptype: self.tap(lambda: self.pick(p)))
            grid.add_widget(tile)
        root.add_widget(grid)
        root.add_widget(self.back_tile("home"))
        self.add_widget(root)

    def pick(self, ptype: int):
        ctx = self.ctx
        ctx.sel_type = ptype
        squares = ctx.controller.squares_for_type(ptype)
        if len(squares) == 1:
            ctx.sel_from = squares[0]
            self.manager.current = "file"
        else:
            self.manager.current = "which"


class WhichScreen(FlowScreen):
    def on_pre_enter(self):
        self.clear_widgets()
        ctx = self.ctx
        squares = ctx.controller.squares_for_type(ctx.sel_type)
        cols = 4 if len(squares) > 2 else 2
        root = BoxLayout(orientation="vertical", padding=10, spacing=8)
        root.add_widget(Label(text=f"Which {PIECE_NAME[ctx.sel_type]}?",
                              font_size=22, font_name="ChakraPetch",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=32))
        grid = GridLayout(cols=cols, spacing=10)
        from ..widgets import Tile

        white = ctx.controller.human_color == chess.WHITE
        for sq in squares:
            tile = Tile(text=chess.square_name(sq).upper(),
                        piece=(white, _KIND[ctx.sel_type]),
                        font_size=22 if cols == 2 else 18, icon_size=48,
                        on_tap=lambda s=sq: self.tap(lambda: self.pick(s)))
            grid.add_widget(tile)
        root.add_widget(grid)
        root.add_widget(self.back_tile("piece"))
        self.add_widget(root)

    def pick(self, sq: int):
        self.ctx.sel_from = sq
        self.manager.current = "file"


class FileScreen(FlowScreen):
    def on_pre_enter(self):
        self.clear_widgets()
        ctx = self.ctx
        files = ctx.controller.files_for(ctx.sel_from)
        root = BoxLayout(orientation="vertical", padding=12, spacing=10)
        root.add_widget(Label(text="To which file?  (a–h)", font_size=24,
                              font_name="ChakraPetch",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=36))
        from ..widgets import Tile

        for row in ((0, 1, 2, 3), (4, 5, 6, 7)):
            strip = GridLayout(cols=4, spacing=TILE_GAP,
                               size_hint=(1, None), height=78)
            for f in row:
                ok = f in files
                tile = Tile(
                    text=chr(ord("a") + f), font_size=30,
                    bg=COLORS["panel_hi"] if ok else COLORS["panel"],
                    fg=COLORS["text"] if ok else COLORS["dim"],
                    on_tap=(lambda ff=f: self.tap(lambda: self.pick(ff))) if ok else None,
                )
                strip.add_widget(tile)
            root.add_widget(strip)
        root.add_widget(self.back_tile("piece"))
        self.add_widget(root)

    def pick(self, f: int):
        self.ctx.sel_file = f
        self.manager.current = "rank"


class RankScreen(FlowScreen):
    def on_pre_enter(self):
        self.clear_widgets()
        ctx = self.ctx
        ranks = ctx.controller.ranks_for(ctx.sel_from, ctx.sel_file)
        root = BoxLayout(orientation="vertical", padding=12, spacing=10)
        fname = chr(ord("a") + ctx.sel_file)
        root.add_widget(Label(text=f"To which rank on {fname}?", font_size=24,
                              font_name="ChakraPetch",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=36))
        from ..widgets import Tile

        for row in ((7, 6, 5, 4), (3, 2, 1, 0)):
            strip = GridLayout(cols=4, spacing=TILE_GAP,
                               size_hint=(1, None), height=62)
            for r in row:
                ok = r in ranks
                tile = Tile(
                    text=str(r + 1), font_size=28,
                    bg=COLORS["panel_hi"] if ok else COLORS["panel"],
                    fg=COLORS["text"] if ok else COLORS["dim"],
                    on_tap=(lambda rr=r: self.tap(lambda: self.pick(rr))) if ok else None,
                )
                strip.add_widget(tile)
            root.add_widget(strip)
        root.add_widget(self.back_tile("file"))
        self.add_widget(root)

    def pick(self, r: int):
        ctx = self.ctx
        to_sq = chess.square(ctx.sel_file, r)
        if ctx.controller.needs_promotion(ctx.sel_from, to_sq):
            ctx.sel_to = to_sq
            self.manager.current = "promote"
        else:
            try:
                ctx.controller.propose(ctx.sel_from, to_sq)
            except Exception:
                self.manager.current = "piece"
                return
            self.manager.current = "confirm"


class PromoteScreen(FlowScreen):
    ORDER = (chess.QUEEN, chess.ROOK, chess.BISHOP, chess.KNIGHT)

    def on_pre_enter(self):
        self.clear_widgets()
        ctx = self.ctx
        root = BoxLayout(orientation="vertical", padding=12, spacing=10)
        root.add_widget(Label(text="Promote to?", font_size=24,
                              font_name="ChakraPetch",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=36))
        grid = GridLayout(cols=4, spacing=TILE_GAP)
        from ..widgets import Tile

        white = ctx.controller.human_color == chess.WHITE
        for p in self.ORDER:
            tile = Tile(text=PIECE_NAME[p],
                        piece=(white, _KIND[p]),
                        font_size=16, icon_size=56,
                        on_tap=lambda pp=p: self.tap(lambda: self.pick(pp)))
            grid.add_widget(tile)
        root.add_widget(grid)
        root.add_widget(self.back_tile("rank"))
        self.add_widget(root)

    def pick(self, promo: int):
        ctx = self.ctx
        try:
            ctx.controller.propose(ctx.sel_from, ctx.sel_to, promotion=promo)
        except Exception:
            self.manager.current = "piece"
            return
        self.manager.current = "confirm"


class ConfirmScreen(FlowScreen):
    def on_pre_enter(self):
        self.clear_widgets()
        ctx = self.ctx
        move = ctx.controller.pending
        if move is None:
            self.manager.current = "piece"
            return
        board = ctx.controller.board
        san = board.san(move)
        piece = board.piece_at(move.from_square)
        white = piece.color == chess.WHITE if piece else True
        kind = _KIND[piece.piece_type] if piece else "P"
        frm, to = chess.square_name(move.from_square), chess.square_name(move.to_square)

        root = BoxLayout(orientation="vertical", padding=12, spacing=10)
        root.add_widget(Label(text="YOU PLAYED", font_size=16,
                              font_name="SpaceGrotesk",
                              color=_hex(COLORS["dim"])[:3] + [1],
                              size_hint=(1, None), height=24))
        from ..widgets import Medallion, Tile

        mid = BoxLayout(orientation="horizontal", spacing=12)
        mid.add_widget(Medallion(piece_png(white, kind, 256), size=96))
        mid.add_widget(Label(text=san, font_size=56, font_name="ChakraPetch",
                             color=_hex(COLORS["accent_soft"])[:3] + [1]))
        root.add_widget(mid)
        root.add_widget(Label(text=f"{frm} → {to}", font_size=22,
                              font_name="DejaVuSans",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=30))
        bar = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=64)
        bar.add_widget(Tile(text="‹ Back", font_size=22,
                            on_tap=lambda: self.tap(self.back)))
        bar.add_widget(Tile(text="Confirm ✓", font_size=24,
                            bg=COLORS["accent"],
                            on_tap=lambda: self.tap(self.commit)))
        root.add_widget(bar)
        self.add_widget(root)

    def back(self):
        self.ctx.controller.cancel()
        self.manager.current = "rank"

    def commit(self):
        ctx = self.ctx
        ctx.controller.commit()
        from ..state import GameStatus

        status, _ = ctx.controller.status()
        if status in (GameStatus.CHECKMATE, GameStatus.STALEMATE, GameStatus.DRAW):
            ctx.finish_game(human_move=True)
            self.manager.current = "gameover"
        else:
            self.manager.current = "thinking"
