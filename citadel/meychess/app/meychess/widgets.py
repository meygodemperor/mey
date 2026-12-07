"""Touch building blocks: press-feedback tiles, header, history strip."""

from __future__ import annotations

from kivy.uix.anchorlayout import AnchorLayout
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
        flex_icon: bool = False,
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
            if flex_icon:
                self.add_widget(Image(source=icon, size_hint=(1, 1)))
            else:
                self.add_widget(Image(source=icon, size_hint=(1, None),
                                      height=icon_size))
        self.label = None
        if text:
            if icon is None and piece is None:
                # Text-only tile (destinations, levels): fill the cell
                # and center both axes so short rows look intentional.
                self.label = Label(
                    text=text,
                    font_size=font_size,
                    font_name=font_name,
                    color=_hex(fg)[:3] + [1],
                    size_hint=(1, 1),
                    halign="center",
                    valign="middle",
                )
            else:
                self.label = Label(
                    text=text,
                    font_size=font_size,
                    font_name=font_name,
                    color=_hex(fg)[:3] + [1],
                    size_hint=(1, None),
                    height=font_size + 12,
                    halign="center",
                    valign="middle",
                )
            # Pin the wrap box so valign actually centers the glyphs.
            self.label.bind(size=lambda inst, v: setattr(
                inst, "text_size", (v[0], v[1])))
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


def fill_grid(grid, cols: int) -> None:
    """Pad the last row with invisible spacers.

    Kivy collapses grid columns that hold no widget, so a partial
    final row would stretch its tiles across the full width. Spacers
    keep every row on the same column rhythm.
    """
    from kivy.uix.widget import Widget

    for _ in range((-len(grid.children)) % cols):
        grid.add_widget(Widget())


class CenterRow(AnchorLayout):
    """A row of fixed-height content, centered as one unit.

    Horizontal BoxLayouts bottom-anchor fixed-size children, which is
    why hero art ends up "in the corner". This centers the whole row.
    """

    def __init__(self, height: int = 92, spacing: int = 14, **kwargs) -> None:
        super().__init__(anchor_x="center", anchor_y="center", **kwargs)
        inner = BoxLayout(orientation="horizontal", spacing=spacing,
                          size_hint=(None, None), height=height)
        inner.bind(minimum_width=inner.setter("width"))
        self.inner = inner
        AnchorLayout.add_widget(self, inner)

    def add_widget(self, widget, *args, **kwargs):  # noqa: D102
        if "inner" in self.__dict__:
            return self.inner.add_widget(widget, *args, **kwargs)
        return super().add_widget(widget, *args, **kwargs)


def san_label(text: str, font_size: int, fg: str) -> Label:
    """SAN text sized exactly to its texture, vertically centered."""
    label = Label(text=text, font_size=font_size, font_name="ChakraPetch",
                  color=_hex(fg)[:3] + [1],
                  size_hint=(None, None), halign="center", valign="middle")

    def _fit(inst, tex):
        inst.size = (tex[0], 92)
        inst.text_size = (tex[0], 92)

    label.bind(texture_size=_fit)
    return label


def hero_card(header_text: str, medallion_source: str, san_text: str,
              sub_text: str) -> BoxLayout:
    """Shared YOU PLAYED / MEYCHESS PLAYS hero — identical geometry.

    Header (18) + centered row (medallion 92 + SAN 48) + sub-line (28).
    Both reply screens build from this so piece and text sit in exactly
    the same place; only the bottom bar and rare warning lines differ.
    """
    root = BoxLayout(orientation="vertical", padding=10, spacing=8)
    root.add_widget(Label(text=header_text, font_size=13,
                          font_name="SpaceGrotesk",
                          color=_hex(COLORS["dim"])[:3] + [1],
                          size_hint=(1, None), height=18))
    row = CenterRow(height=92, spacing=14)
    row.add_widget(Medallion(medallion_source, size=92))
    row.add_widget(san_label(san_text, 48, COLORS["accent_soft"]))
    root.add_widget(row)
    root.add_widget(Label(text=sub_text, font_size=20,
                          font_name="DejaVuSans",
                          color=_hex(COLORS["text"])[:3] + [1],
                          size_hint=(1, None), height=28))
    return root


def _hex(h: str) -> list[float]:
    h = h.lstrip("#")
    return [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
