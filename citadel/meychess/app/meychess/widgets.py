"""Touch building blocks: press-feedback tiles, header, history strip."""

from __future__ import annotations

from kivy.uix.behaviors import ButtonBehavior
from kivy.clock import Clock
from kivy.graphics import Color, RoundedRectangle
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.image import Image
from kivy.uix.label import Label

from .state import COLORS

RADIUS = 14


class Medallion(BoxLayout):
    """Light disc behind a chess piece so black pieces read on dark UI."""

    def __init__(self, source: str, size: int = 88,
                 bg: str = COLORS["white_sq"], **kwargs) -> None:
        super().__init__(size_hint=(None, None), size=(size, size), **kwargs)
        with self.canvas.before:
            Color(*_hex(bg))
            self._rect = RoundedRectangle(radius=[size // 2])
        self.bind(pos=self._sync, size=self._sync)
        self.add_widget(Image(source=source, size_hint=(1, 1)))

    def _sync(self, *_):
        self._rect.pos = self.pos
        self._rect.size = self.size


class Tile(ButtonBehavior, BoxLayout):
    """Big rounded touch target with press flash + optional icon + label.

    Text defaults to DejaVuSans: it covers every symbol we use
    (arrows, check mark, warning sign, chess glyphs). Kivy has no
    font fallback, so SpaceGrotesk/ChakraPetch are headings-only.

    icon=  small action glyph (fixed height, centered, never stretched).
    piece= (white, kind) chess piece shown on a light Medallion.
    """

    def __init__(
        self,
        text: str = "",
        icon: str | None = None,
        piece: tuple | None = None,
        disc: str = COLORS["white_sq"],
        font_size: int = 26,
        font_name: str = "DejaVuSans",
        bg: str = COLORS["panel_hi"],
        bg_down: str = COLORS["accent"],
        fg: str = COLORS["text"],
        icon_size: int = 40,
        on_tap=None,
        **kwargs,
    ) -> None:
        super().__init__(orientation="vertical", **kwargs)
        self._bg = bg
        self._bg_down = bg_down
        self._on_tap = on_tap
        with self.canvas.before:
            self._col = Color(*_hex(bg))
            self._rect = RoundedRectangle(radius=[RADIUS])
        self.bind(pos=self._sync, size=self._sync)
        if piece is not None:
            from .theme import piece_png

            white, kind = piece
            wrap = BoxLayout(size_hint=(1, None), height=icon_size + 16)
            wrap.add_widget(BoxLayout())  # centering spacer
            wrap.add_widget(Medallion(piece_png(white, kind, 128),
                                      size=icon_size + 16, bg=disc))
            wrap.add_widget(BoxLayout())
            self.add_widget(wrap)
        elif icon:
            self.add_widget(Image(source=icon, size_hint=(1, None),
                                  height=icon_size))
        self.label = None
        if text:
            self.label = Label(
                text=text,
                font_size=font_size,
                font_name=font_name,
                color=_hex(fg)[:3] + [1],
                size_hint=(1, None),
                height=font_size + 12,
                halign="center",
            )
            self.add_widget(self.label)
        self.bind(state=self._flash)

    def _sync(self, *_):
        self._rect.pos = self.pos
        self._rect.size = self.size

    def _flash(self, *_):
        self._col.rgb = _hex(self._bg_down if self.state == "down" else self._bg)

    def on_release(self):
        if self._on_tap is not None:
            cb, delay = (self._on_tap, 0) if not isinstance(self._on_tap, tuple) else self._on_tap
            if delay:
                Clock.schedule_once(lambda _dt: cb(), delay)
            else:
                cb()


class HeaderBar(BoxLayout):
    """44 px status bar: title left, turn/check chip right."""

    def __init__(self, **kwargs) -> None:
        super().__init__(orientation="horizontal", size_hint=(1, None), height=44, **kwargs)
        with self.canvas.before:
            Color(*_hex(COLORS["panel"]))
            self._rect = RoundedRectangle(radius=[0])
        self.bind(pos=self._sync, size=self._sync)
        self.title = Label(
            text="MeyChess", font_size=22, font_name="ChakraPetch",
            color=_hex(COLORS["dim"])[:3] + [1], halign="left",
            size_hint=(0.55, 1), text_size=(None, None),
        )
        self.chip = Label(
            text="", font_size=20, font_name="DejaVuSans",
            color=_hex(COLORS["text"])[:3] + [1], halign="right",
            size_hint=(0.45, 1),
        )
        self.add_widget(self.title)
        self.add_widget(self.chip)

    def _sync(self, *_):
        self._rect.pos = self.pos
        self._rect.size = self.size


class HistoryStrip(BoxLayout):
    """Bottom strip: last moves as '1. e4 e5' text. Scroll-free, shows tail."""

    def __init__(self, **kwargs) -> None:
        super().__init__(orientation="horizontal", size_hint=(1, None), height=34, **kwargs)
        self.label = Label(
            text="", font_size=14, font_name="DejaVuSans",
            color=_hex(COLORS["dim"])[:3] + [1], halign="center",
        )
        self.add_widget(self.label)

    def show(self, sans: list[str]) -> None:
        parts = []
        for i in range(0, len(sans), 2):
            n = i // 2 + 1
            white, black = sans[i], sans[i + 1] if i + 1 < len(sans) else ""
            parts.append(f"{n}. {white} {black}".strip())
        tail = "   ".join(parts[-3:])
        self.label.text = tail if tail else "— new game —"


def _hex(h: str) -> list[float]:
    h = h.lstrip("#")
    return [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
