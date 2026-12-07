"""Move-entry screens: one MoveScreen (piece strip + move list) + confirm."""

from __future__ import annotations

import chess
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.gridlayout import GridLayout
from kivy.uix.label import Label
from kivy.uix.screenmanager import Screen
from kivy.uix.scrollview import ScrollView

from ..controller import PIECE_NAME, IllegalTap
from ..state import COLORS, GameStatus
from ..theme import piece_png
from ..widgets import Tile, _hex

_KIND = {chess.PAWN: "P", chess.KNIGHT: "N", chess.BISHOP: "B",
         chess.ROOK: "R", chess.QUEEN: "Q", chess.KING: "K"}


class FlowScreen(Screen):
    @property
    def ctx(self):
        return self.manager.ctx

    def small_back(self, target: str) -> BoxLayout:
        """Compact 48px back button for the header row."""
        box = BoxLayout(size_hint=(None, None), size=(52, 34))
        box.add_widget(Tile(text="‹", font_size=20,
                            on_tap=lambda: self.tap_back(target)))
        return box

    def tap_back(self, target: str):
        self.ctx.sel_type = getattr(self.ctx, "sel_type", None)
        self.manager.current = target


class MoveScreen(FlowScreen):
    """All move entry on one screen.

    Top: every piece type, always visible; types with no legal moves
    are blanked out (dark disc, no tap). Below: every legal move of the
    selected type as its own SAN button (castling, captures and
    promotions included — no extra screens).
    """

    def on_pre_enter(self):
        ctx = self.ctx
        movable = ctx.controller.movable_types()
        if getattr(ctx, "sel_type", None) not in movable:
            ctx.sel_type = movable[0] if movable else None
        self.refresh()

    def refresh(self):
        self.clear_widgets()
        ctx = self.ctx
        white = ctx.controller.human_color == chess.WHITE
        movable = set(ctx.controller.movable_types())

        root = BoxLayout(orientation="vertical", padding=10, spacing=7)
        head = BoxLayout(orientation="horizontal", spacing=8,
                         size_hint=(1, None), height=34)
        head.add_widget(self.small_back("home"))
        side = "White" if ctx.controller.human_color == chess.WHITE else "Black"
        head.add_widget(Label(text=f"Pick your move — {side}", font_size=19,
                              font_name="ChakraPetch",
                              color=_hex(COLORS["text"])[:3] + [1]))
        root.add_widget(head)

        strip = GridLayout(cols=6, spacing=6, size_hint=(1, None), height=72)
        for ptype in (chess.PAWN, chess.KNIGHT, chess.BISHOP,
                      chess.ROOK, chess.QUEEN, chess.KING):
            ok = ptype in movable
            sel = ctx.sel_type == ptype
            strip.add_widget(Tile(
                text="", piece=(white, _KIND[ptype]),
                icon_size=44,
                disc=COLORS["white_sq"] if ok else COLORS["panel"],
                bg=COLORS["accent"] if sel else COLORS["panel_hi"],
                on_tap=(lambda p=ptype: self.pick_type(p)) if ok else None,
            ))
        root.add_widget(strip)

        moves = self.moves_for(ctx.sel_type) if ctx.sel_type else []
        if moves:
            name = PIECE_NAME[ctx.sel_type]
            root.add_widget(Label(
                text=f"{name} — {len(moves)} move{'s' if len(moves) != 1 else ''}",
                font_size=13, font_name="SpaceGrotesk",
                color=_hex(COLORS["dim"])[:3] + [1],
                size_hint=(1, None), height=18))
            scroll = ScrollView(do_scroll_x=False)
            grid = GridLayout(cols=4, spacing=8, size_hint_y=None)
            grid.bind(minimum_height=grid.setter("height"))
            for mv in moves:
                try:
                    san = ctx.controller.board.san(mv)
                except Exception:
                    san = mv.uci()
                grid.add_widget(Tile(
                    text=san, font_size=19,
                    size_hint=(1, None), height=56,
                    on_tap=lambda m=mv: self.pick_move(m)))
            scroll.add_widget(grid)
            root.add_widget(scroll)
        else:
            root.add_widget(Label(text="No legal moves.", font_size=18,
                                  font_name="SpaceGrotesk",
                                  color=_hex(COLORS["dim"])[:3] + [1]))
        self.add_widget(root)

    def moves_for(self, ptype: int | None) -> list:
        if ptype is None:
            return []
        board = self.ctx.controller.board
        moves = [m for m in board.legal_moves
                 if (p := board.piece_at(m.from_square)) is not None
                 and p.piece_type == ptype and p.color == board.turn]
        try:
            return sorted(moves, key=board.san)
        except Exception:
            return moves

    def pick_type(self, ptype: int):
        self.ctx.sel_type = ptype
        self.refresh()

    def pick_move(self, move):
        ctx = self.ctx
        piece = ctx.controller.board.piece_at(move.from_square)
        promo = move.promotion
        try:
            ctx.controller.propose(move.from_square, move.to_square,
                                   promotion=promo)
        except IllegalTap:
            return
        self.manager.current = "confirm"


class ConfirmScreen(FlowScreen):
    def on_pre_enter(self):
        self.clear_widgets()
        ctx = self.ctx
        move = ctx.controller.pending
        if move is None:
            self.manager.current = "move"
            return
        board = ctx.controller.board
        san = board.san(move)
        piece = board.piece_at(move.from_square)
        white = piece.color == chess.WHITE if piece else True
        kind = _KIND[piece.piece_type] if piece else "P"
        frm, to = chess.square_name(move.from_square), chess.square_name(move.to_square)

        root = BoxLayout(orientation="vertical", padding=10, spacing=8)
        root.add_widget(Label(text="YOU PLAYED", font_size=13,
                              font_name="SpaceGrotesk",
                              color=_hex(COLORS["dim"])[:3] + [1],
                              size_hint=(1, None), height=18))
        from ..widgets import Medallion

        mid = BoxLayout(orientation="horizontal", spacing=12)
        mid.add_widget(Medallion(piece_png(white, kind, 256), size=92))
        mid.add_widget(Label(text=san, font_size=48, font_name="ChakraPetch",
                             color=_hex(COLORS["accent_soft"])[:3] + [1]))
        root.add_widget(mid)
        root.add_widget(Label(text=f"{frm} → {to}", font_size=20,
                              font_name="DejaVuSans",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=28))
        bar = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=58)
        bar.add_widget(Tile(text="‹ Back", font_size=22,
                            on_tap=lambda: self.tap_back("move")))
        bar.add_widget(Tile(text="Confirm ✓", font_size=24,
                            bg=COLORS["accent"],
                            on_tap=lambda: self.tap_commit()))
        root.add_widget(bar)
        self.add_widget(root)

    def tap_back(self, target: str):
        self.ctx.controller.cancel()
        self.manager.current = target

    def tap_commit(self):
        ctx = self.ctx
        ctx.controller.commit()
        status, _ = ctx.controller.status()
        if status in (GameStatus.CHECKMATE, GameStatus.STALEMATE, GameStatus.DRAW):
            ctx.finish_game(human_move=True)
            self.manager.current = "gameover"
        else:
            self.manager.current = "thinking"
