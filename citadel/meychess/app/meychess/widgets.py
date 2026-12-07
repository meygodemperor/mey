"""Touch building blocks: press-feedback tiles, header, history strip."""

from __future__ import annotations

from kivy.uix.anchorlayout import AnchorLayout
from kivy.uix.behaviors import ButtonBehavior
from kivy.clock import Clock
from kivy.graphics import Color, Line, RoundedRectangle
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.image import Image
from kivy.uix.label import Label

from .state import COLORS

RADIUS = 14


class Medallion(AnchorLayout):
    """Light disc behind a chess piece so black pieces read on dark UI.

    Soft drop shadow + thin accent ring so the disc sits proud of the
    background instead of looking pasted on. The art is inset to ~3/4
    of the disc so it never touches the ring.
    """

    def __init__(self, source: str, size: int = 88,
                 bg: str = COLORS["white_sq"],
                 ring: str = COLORS["accent_soft"], **kwargs) -> None:
        super().__init__(anchor_x="center", anchor_y="center",
                         size_hint=(None, None), size=(size, size), **kwargs)
        with self.canvas.before:
            Color(0, 0, 0, 0.35)
            self._shadow = RoundedRectangle(radius=[size // 2])
            Color(*_hex(bg))
            self._rect = RoundedRectangle(radius=[size // 2])
        with self.canvas.after:
            Color(*_hex(ring))
            self._ring = Line(circle=(0, 0, 1, 0, 360), width=3)
        self.bind(pos=self._sync, size=self._sync)
        art = int(size * 0.75)
        self.add_widget(Image(source=source, size_hint=(None, None),
                              size=(art, art)))
        self._sync()

    def _sync(self, *_):
        s = min(self.width, self.height)
        self._rect.pos = self.pos
        self._rect.size = (s, s)
        self._shadow.pos = (self.x + 2, self.y - 3)
        self._shadow.size = (s, s)
        self._ring.circle = (self.center_x, self.center_y, s / 2 - 2, 0, 360)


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


class CountdownRing(AnchorLayout):
    """Circular countdown: accent arc shrinks clockwise from the top.

    Seconds shown in the middle. Calls on_done once at zero; the owner
    must stop() it when leaving early so it never fires on a dead screen.
    """

    def __init__(self, duration: float = 10.0, size_px: int = 64,
                 on_done=None, **kwargs) -> None:
        super().__init__(anchor_x="center", anchor_y="center",
                         size_hint=(None, None), size=(size_px, size_px),
                         **kwargs)
        import math

        self._math = math
        self.duration = duration
        self._on_done = on_done
        self._t = 0.0
        self._frac = 1.0
        self._ev = None
        with self.canvas.before:
            Color(*_hex(COLORS["panel_hi"]))
            self._track = Line(circle=(0, 0, 1, 0, 360), width=5)
            Color(*_hex(COLORS["accent"]))
            self._arc = Line(circle=(0, 0, 1, 90, 450),
                             width=5, cap="round")
        self._label = Label(text="", font_size=20, font_name="DejaVuSans",
                            color=_hex(COLORS["text"])[:3] + [1])
        self.add_widget(self._label)
        self.bind(pos=self._sync, size=self._sync)
        self._sync()

    def _sync(self, *_):
        # Canvas coords live in the parent's space: offset by our pos.
        cx = self.x + self.width / 2
        cy = self.y + self.height / 2
        r = min(self.width, self.height) / 2 - 5
        self._track.circle = (cx, cy, r, 0, 360)
        self._arc.circle = (cx, cy, r, 90 - 360 * self._frac, 90)

    def start(self) -> None:
        self.stop()
        self._t = 0.0
        self._ev = Clock.schedule_interval(self._step, 0.05)

    def stop(self) -> None:
        if self._ev is not None:
            self._ev.cancel()
            self._ev = None

    def _step(self, dt: float) -> None:
        self._t += dt
        self._frac = max(0.0, 1.0 - self._t / self.duration)
        self._sync()
        self._label.text = str(max(0, self._math.ceil(self.duration - self._t)))
        if self._frac <= 0:
            self.stop()
            if self._on_done is not None:
                self._on_done()


def hero_card(header_text: str, medallion_source: str, san_text: str,
              sub_text: str) -> BoxLayout:
    """MEYCHESS PLAYS hero: header + centered medallion + centered SAN.

    Header (18) + centered medallion (100) + centered SAN (52) + sub (28).
    Both screens build from this so the piece sits dead-center in exactly
    the same place; only surrounding bars and rare warning lines differ.
    """
    root = BoxLayout(orientation="vertical", padding=10, spacing=8)
    root.add_widget(Label(text=header_text, font_size=13,
                          font_name="SpaceGrotesk",
                          color=_hex(COLORS["dim"])[:3] + [1],
                          size_hint=(1, None), height=18))
    med_wrap = AnchorLayout(anchor_x="center", anchor_y="center",
                            size_hint=(1, None), height=100)
    med_wrap.add_widget(Medallion(medallion_source, size=96))
    root.add_widget(med_wrap)
    san = Label(text=san_text, font_size=48, font_name="ChakraPetch",
                color=_hex(COLORS["accent_soft"])[:3] + [1],
                size_hint=(1, None), height=52,
                halign="center", valign="middle")
    san.bind(size=lambda inst, v: setattr(inst, "text_size", (v[0], v[1])))
    root.add_widget(san)
    root.add_widget(Label(text=sub_text, font_size=20,
                          font_name="DejaVuSans",
                          color=_hex(COLORS["text"])[:3] + [1],
                          size_hint=(1, None), height=28))
    return root


def _hex(h: str) -> list[float]:
    h = h.lstrip("#")
    return [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
