"""MeyChessApp: ScreenManager, shared context, kiosk window setup."""

from __future__ import annotations

import os
from datetime import datetime

import chess
from kivy.app import App
from kivy.core.text import LabelBase
from kivy.core.window import Window
from kivy.uix.screenmanager import ScreenManager, SlideTransition

from .controller import GameController
from .state import COLORS
from .theme import FONTS, W


class Ctx:
    """Mutable session state shared by all screens."""

    def __init__(self) -> None:
        # Local archive first: the truth the app owns. Sync flushes it in
        # the background only when sync.env is configured; game flow
        # never waits on or breaks from either. MEYCHESS_ARCHIVE=off
        # disables both (tests, stray runs).
        self.recorder = None
        self.sync_engine = None
        if os.environ.get("MEYCHESS_ARCHIVE", "") != "off":
            try:
                from .recorder import Recorder

                self.recorder = Recorder()
            except Exception:
                self.recorder = None
        if self.recorder is not None:
            try:
                from .sync import SyncEngine

                self.sync_engine = SyncEngine(self.recorder)
                self.sync_engine.start()
            except Exception:
                self.sync_engine = None
        self.controller = GameController(recorder=self.recorder)
        self.level = "Casual"
        self.pending_level = "Casual"
        self.pending_side = True  # True = human plays White
        self.sel_type: int = chess.PAWN
        self.sel_from: int = chess.E2
        self.sel_file: int = 4
        self.sel_to: int = chess.E4
        self.last_info: dict | None = None
        self.last_pgn: str | None = None
        # True right after the reply screen's countdown auto-advanced: the
        # next back shows the AI's move again before any undo happens.
        self.reply_auto_advanced = False
        # The landing screen IS a playable game. If a restart interrupted
        # one, restore it (same archive row, same level); only a cold boot
        # opens a fresh row. MEYCHESS_SESSION=off (tests) skips persistence.
        self.resumed_notice: str | None = None
        self.engine_pending = False
        restored = False
        if self.recorder is not None:
            try:
                from .session import load_current, restore_current

                state = load_current()
                if state is not None and restore_current(self.controller, state):
                    if self.recorder.resume(
                            state.get("game_id") or "",
                            self.controller.human_color,
                            state.get("level"), len(state["uci"])):
                        self.level = state.get("level") or self.level
                        self.pending_level = self.level
                        self.pending_side = self.controller.human_color == chess.WHITE
                        side = ("White" if self.controller.human_color == chess.WHITE
                                else "Black")
                        self.resumed_notice = (
                            f"Game restored — move "
                            f"{self.controller.board.ply() // 2 + 1} · {side}")
                        self.engine_pending = (
                            self.controller.board.turn != self.controller.human_color
                            and not self.controller.board.is_game_over(claim_draw=True))
                        restored = True
            except Exception:
                restored = False
        if not restored and self.recorder is not None:
            self.controller.new_game(human_color=True, level=self.level)
        if self.recorder is not None:
            from .session import save_current

            self.controller.on_session = lambda: save_current(
                self.controller, self.level)

    def finish_game(self, human_move: bool) -> None:
        """Save the finished game PGN to ~/.config/meychess/games/."""
        del human_move  # recorded in headers by controller.to_pgn
        try:
            d = os.path.join(os.path.expanduser("~"), ".config", "meychess", "games")
            os.makedirs(d, exist_ok=True)
            stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
            path = os.path.join(d, f"meychess-{stamp}.pgn")
            with open(path, "w") as f:
                f.write(self.controller.to_pgn())
            self.last_pgn = path
        except Exception:
            self.last_pgn = None


class MeyChessApp(App):
    def __init__(self, show_cursor: bool = True, **kwargs) -> None:
        super().__init__(**kwargs)
        self._show_cursor = show_cursor

    def build(self):
        for name, fname in (
            ("Oswald", "Oswald-Medium.ttf"),
            ("Oswald-Bold", "Oswald-Bold.ttf"),
            ("ChakraPetch", "ChakraPetch-Medium.ttf"),
            ("ChakraPetch-Bold", "ChakraPetch-Bold.ttf"),
            ("SpaceGrotesk", "SpaceGrotesk-Medium.ttf"),
            ("SpaceGrotesk-Bold", "SpaceGrotesk-Bold.ttf"),
            ("DejaVuSans", "DejaVuSans.ttf"),
        ):
            path = os.path.join(FONTS, fname)
            if os.path.exists(path):
                LabelBase.register(name=name, fn_regular=path)

        Window.clearcolor = _hex1(COLORS["base"])
        Window.show_cursor = self._show_cursor

        from .screens.flow import DestScreen, PieceScreen
        from .screens.meta import (
            GameOverScreen, NewGameScreen, ReplyReviewScreen, ReplyScreen,
            ThinkingScreen,
        )

        mgr = ScreenManager(transition=SlideTransition(duration=0.2))
        # Paper backdrop behind every screen: guarantees the light theme on
        # the device (not just the window clear color) and keeps ink text
        # readable everywhere. Single rect on the manager, not per screen.
        from kivy.graphics import Color, Rectangle

        with mgr.canvas.before:
            Color(*_hex1(COLORS["base"])[:3])
            _bg = Rectangle(pos=mgr.pos, size=mgr.size)
        mgr.bind(pos=lambda *_: setattr(_bg, "pos", mgr.pos),
                 size=lambda *_: setattr(_bg, "size", mgr.size))
        mgr.ctx = Ctx()  # type: ignore[attr-defined]
        for cls, name in (
            (PieceScreen, "piece"),
            (DestScreen, "dest"),
            (ThinkingScreen, "thinking"),
            (ReplyScreen, "reply"), (ReplyReviewScreen, "reply-review"),
            (NewGameScreen, "newgame"),
            (GameOverScreen, "gameover"),
        ):
            mgr.add_widget(cls(name=name))
        # A restored game may owe the engine a reply (interrupted while
        # thinking): the thinking screen drives itself, no tap needed.
        mgr.current = "thinking" if mgr.ctx.engine_pending else "piece"
        self.manager = mgr
        from kivy.clock import Clock

        Clock.schedule_interval(self._refresh_dots, 1.0)
        return mgr

    def _refresh_dots(self, _dt) -> bool:
        """One tick a second: every top-bar dot reads the flush state."""
        from .widgets import refresh_sync_dots

        engine = self.manager.ctx.sync_engine
        refresh_sync_dots(engine.state() if engine is not None else "off")
        return True

    def on_stop(self):
        ctx = getattr(self.manager, "ctx", None) if self.manager else None
        if ctx is not None and ctx.sync_engine is not None:
            ctx.sync_engine.stop()


def _hex1(h: str):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)) + (1,)


def main() -> None:
    MeyChessApp().run()
