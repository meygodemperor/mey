"""Home, thinking, reply, new-game and game-over screens."""

from __future__ import annotations

import threading

import chess
from kivy.clock import Clock
from kivy.uix.anchorlayout import AnchorLayout
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.gridlayout import GridLayout
from kivy.uix.image import Image
from kivy.uix.label import Label
from kivy.uix.screenmanager import Screen
from kivy.uix.widget import Widget

from ..engine import LEVELS
from ..state import COLORS, GameStatus
from ..theme import icon_png, piece_png
from ..widgets import _hex, accent_bar, paper_root, sync_dot_rail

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

        root = paper_root(padding=40)
        self.dots = Label(text="MeyChess is thinking", font_size=26,
                          font_name="Oswald-Bold",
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
        bar.add_widget(sync_dot_rail(58))
        root.add_widget(bar)
        root.add_widget(Widget())  # pin content to the top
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

        root = hero_card(piece_png(engine_white, kind, 256),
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
        # Eye + title as one snug centered lockup: symmetric 104px rails on
        # both sides plus a group width fitted to the real text keep the
        # composite exactly on the screen's center line.
        mid = AnchorLayout(anchor_x="center", anchor_y="center")
        vbox = BoxLayout(orientation="vertical", spacing=0,
                         size_hint=(None, None), size=(200, 66))
        eyebox = AnchorLayout(anchor_x="center", anchor_y="center",
                              size_hint=(None, None), size=(200, 42))
        eyebox.add_widget(Image(source=icon_png("avatar", 64),
                               size_hint=(None, None), size=(40, 40)))
        vbox.add_widget(eyebox)
        glabel = Label(text="MEYCHESS PLAYS", font_size=18,
                       font_name="Oswald-Bold",
                       color=_hex(COLORS["text"])[:3] + [1],
                       size_hint=(None, None), size=(200, 24),
                       text_size=(1000, 24), halign="left",
                       valign="middle")
        vbox.add_widget(glabel)

        def _fit_lockup(*_args):
            tw, th = glabel.texture_size
            if th > 30 or tw <= 0:
                # Texture not laid out as a single line yet: keep the
                # wide measure box so it never wraps, then re-fit.
                glabel.text_size = (1000, 24)
                return
            w = max(64.0, float(tw))
            vbox.width = w
            eyebox.width = w
            glabel.width = w
            glabel.text_size = (w, 24)
            glabel.halign = "center"

        glabel.bind(texture_size=lambda *_a: _fit_lockup())
        _fit_lockup()
        mid.add_widget(vbox)
        top.add_widget(mid)
        rail = AnchorLayout(anchor_x="center", anchor_y="center",
                            size_hint=(None, None), size=(104, 66))
        ring = CountdownRing(duration=10.0, size_px=60,
                             on_done=lambda: self._auto_next())
        rail.add_widget(ring)
        top.add_widget(rail)
        top.add_widget(sync_dot_rail())
        root.add_widget(top, index=len(root.children))
        # Flush top bar against the screen top: no blank strip above it.
        root.padding = (10, 0, 10, 10)
        # Stretch spacer takes all free space at the bottom so the content
        # pins to the top instead of pooling empty space above the bar.
        root.add_widget(Widget())
        self.add_widget(root)
        self._ring = ring
        ring.start()

    def on_pre_leave(self):
        ring = getattr(self, "_ring", None)
        if ring is not None:
            ring.stop()
            self._ring = None

    def _auto_next(self):
        # The countdown ran out: the operator may want to see this reply
        # again — the next back on the piece screen re-opens it here.
        self.manager.ctx.reply_auto_advanced = True
        self.manager.current = "piece"


class ReplyReviewScreen(MetaScreen):
    """The AI's last move, re-shown after the countdown auto-advanced —
    no timer running. Back here means the real undo: the takeback, with
    its physical-board rewind instructions on the piece screen."""

    def on_pre_enter(self):
        self.clear_widgets()
        ctx = self.ctx
        info = ctx.last_info or {}
        engine_white = not (ctx.controller.human_color == chess.WHITE)
        import chess as _ch

        to_sq = _ch.parse_square(info.get("dest", "e4"))
        piece = ctx.controller.board.piece_at(to_sq)
        kind = _KIND[piece.piece_type] if piece else "P"

        from ..widgets import Tile, hero_card, sync_dot_rail

        root = hero_card(piece_png(engine_white, kind, 256),
                         info.get("san", "?"), info.get("plain", ""))
        for line in info.get("extra", []):
            root.add_widget(Label(text="⚠ " + line, font_size=16,
                                  font_name="DejaVuSans",
                                  color=_hex(COLORS["warn"])[:3] + [1],
                                  size_hint=(1, None), height=24))
        top = BoxLayout(orientation="horizontal", spacing=8,
                        size_hint=(1, None), height=66)
        back = BoxLayout(size_hint=(None, None), size=(104, 66))
        back.add_widget(Tile(text="‹ Back", font_size=22,
                             on_tap=lambda: self.tap_back()))
        top.add_widget(back)
        mid = AnchorLayout(anchor_x="center", anchor_y="center")
        mid.add_widget(Label(text="THE AI PLAYED", font_size=18,
                             font_name="Oswald-Bold",
                             color=_hex(COLORS["text"])[:3] + [1]))
        top.add_widget(mid)
        top.add_widget(sync_dot_rail())
        root.add_widget(top, index=len(root.children))
        root.padding = (10, 0, 10, 10)
        root.add_widget(Widget())
        self.add_widget(root)

    def tap_back(self):
        ctx = self.ctx
        ctx.reply_auto_advanced = False
        ctx.controller.takeback_fullmove()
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
        root = paper_root()
        # Avatar lockup + title in one row: header space is precious at 320px.
        mark = BoxLayout(orientation="horizontal", spacing=8,
                         size_hint=(1, None), height=40)
        mark.add_widget(Image(source=icon_png("avatar", 64),
                              size_hint=(None, None), size=(32, 32)))
        mark.add_widget(Label(text="NEW GAME — PLAY AS?", font_size=18,
                              font_name="Oswald-Bold",
                              color=_hex(COLORS["text"])[:3] + [1],
                              halign="left", valign="middle"))
        mark.add_widget(sync_dot_rail(40))
        root.add_widget(mark)
        root.children[-1].children[0].bind(
            size=lambda inst, v: setattr(inst, "text_size", (v[0], v[1])))
        root.add_widget(accent_bar())
        sides = BoxLayout(orientation="horizontal", spacing=12,
                          size_hint=(1, None), height=84)
        for white, name in ((True, "White"), (False, "Black")):
            sel = ctx.pending_side == white
            sides.add_widget(Tile(
                text=name, piece=(white, "K"), icon_size=36, font_size=19,
                medallion=False,
                bg=COLORS["accent"] if sel else COLORS["panel"],
                fg=COLORS["on_accent"] if sel else COLORS["ink"],
                on_tap=lambda w=white: self.tap(lambda: self.set_side(w))))
        root.add_widget(sides)
        root.add_widget(Label(text=f"Difficulty — {ctx.pending_level}",
                              font_size=20,
                              font_name="Oswald-Bold",
                              color=_hex(COLORS["text"])[:3] + [1],
                              size_hint=(1, None), height=22))
        grid = GridLayout(cols=5, spacing=8, size_hint=(1, None), height=44)
        for i, name in enumerate(LEVELS, start=1):
            sel = ctx.pending_level == name
            grid.add_widget(Tile(
                text=str(i), font_size=20,
                bg=COLORS["accent"] if sel else COLORS["panel"],
                fg=COLORS["on_accent"] if sel else COLORS["ink"],
                on_tap=lambda n=name: self.tap(lambda: self.set_level(n))))
        root.add_widget(grid)
        bar = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=48)
        if not ctx.controller.board.move_stack:
            bar.add_widget(Tile(text="‹ Back", font_size=19,
                                on_tap=lambda: self.tap(lambda: setattr(
                                    self.manager, "current", "piece"))))
        bar.add_widget(Tile(text="Start ▶", font_size=21, bg=COLORS["accent"],
                            fg=COLORS["on_accent"],
                            on_tap=lambda: self.tap(self.start)))
        root.add_widget(bar)
        root.add_widget(Widget())  # pin content to the top
        self.add_widget(root)

    def set_side(self, white: bool):
        self.ctx.pending_side = white
        self.on_pre_enter()

    def set_level(self, name: str):
        self.ctx.pending_level = name
        self.on_pre_enter()

    def start(self):
        ctx = self.ctx
        ctx.resumed_notice = None  # a new game retires the banner
        ctx.reply_auto_advanced = False
        ctx.controller.new_game(
            human_color=chess.WHITE if ctx.pending_side else chess.BLACK,
            level=ctx.pending_level)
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
            line = "You win!" if human_won else "MeyChess wins."
        elif status == GameStatus.STALEMATE:
            line = "No legal moves — draw."
        else:
            line = "Draw."
        root = paper_root()
        top = BoxLayout(orientation="horizontal", spacing=8,
                        size_hint=(1, None), height=60)
        top.add_widget(Image(source=icon_png("avatar", 48),
                             size_hint=(None, None), size=(48, 48)))
        title_label = Label(text=f"{title}  {result or ''}", font_size=30,
                            font_name="Oswald-Bold",
                            color=_hex(COLORS["accent_soft"])[:3] + [1],
                            halign="center", valign="middle")
        title_label.bind(size=lambda inst, v: setattr(
            inst, "text_size", (v[0], v[1])))
        top.add_widget(title_label)
        # Sync dot sits in the mirror rail so the title stays centered.
        top.add_widget(sync_dot_rail(48, width=48))
        root.add_widget(top)
        root.add_widget(accent_bar())
        # Weighted stretch pair puts the message exactly on the screen's
        # vertical center (measured: equal weights sat ~13px low because the
        # header block outweighs the button bar).
        root.add_widget(Widget(size_hint=(1, 0.36)))
        line_label = Label(text=line, font_size=32,
                           font_name="Oswald-Bold",
                           color=_hex(COLORS["text"])[:3] + [1],
                           size_hint=(1, None), height=44,
                           halign="center", valign="middle")
        line_label.bind(size=lambda inst, v: setattr(
            inst, "text_size", (v[0], v[1])))
        root.add_widget(line_label)
        root.add_widget(Widget(size_hint=(1, 0.64)))  # buttons stay at bottom
        bar = BoxLayout(orientation="horizontal", spacing=12,
                        size_hint=(1, None), height=56)
        bar.add_widget(Tile(text="Rematch", font_size=21, bg=COLORS["accent"],
                            fg=COLORS["on_accent"],
                            on_tap=lambda: self.tap(self.rematch)))
        bar.add_widget(Tile(text="New game", font_size=19,
                            on_tap=lambda: self.tap(lambda: setattr(
                                self.manager, "current", "newgame"))))
        root.add_widget(bar)
        self.add_widget(root)

    def rematch(self):
        ctx = self.ctx
        ctx.reply_auto_advanced = False
        ctx.controller.new_game(human_color=ctx.controller.human_color)
        if ctx.controller.human_color == chess.BLACK:
            self.manager.current = "thinking"
        else:
            self.manager.current = "piece"
