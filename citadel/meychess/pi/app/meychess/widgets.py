"""Touch building blocks: press-feedback tiles, header, history strip."""

from __future__ import annotations

import weakref

from kivy.uix.anchorlayout import AnchorLayout
from kivy.uix.behaviors import ButtonBehavior
from kivy.clock import Clock
from kivy.graphics import Color, Ellipse, Line, RoundedRectangle
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.image import Image
from kivy.uix.label import Label

from .state import COLORS

RADIUS = 14

# Every live SyncDot registers here; the app-level clock refreshes them.
_SYNC_DOTS: weakref.WeakSet = weakref.WeakSet()


class SyncDot(AnchorLayout):
    """Tiny green/red archive-sync dot for every screen's top bar.

    Green: the local archive is fully pushed. Red: rows are queued —
    the flush thread keeps trying, the game never waits. Hidden: sync
    not configured (laptop dev). State arrives from the app-level
    clock; the flush thread never touches widgets.
    """

    def __init__(self, size_px: int = 18, **kwargs) -> None:
        super().__init__(anchor_x="center", anchor_y="center",
                         size_hint=(None, None), size=(size_px, size_px),
                         **kwargs)
        with self.canvas.before:
            self._col = Color(0, 0, 0, 0)
            self._disc = Ellipse()
        self.bind(pos=self._sync, size=self._sync)
        self._sync()
        _SYNC_DOTS.add(self)

    def _sync(self, *_):
        self._disc.pos = self.pos
        self._disc.size = self.size

    def refresh(self, state: str) -> None:
        if state == "green":
            self._col.rgb = _hex(COLORS["good"])[:3]
            self._col.a = 1
        elif state == "red":
            self._col.rgb = _hex(COLORS["bad"])[:3]
            self._col.a = 1
        else:
            self._col.a = 0


def sync_dot_rail(height: int = 66, width: int = 24) -> BoxLayout:
    """A right-hand top-bar rail holding the archive-sync dot."""
    rail = AnchorLayout(anchor_x="center", anchor_y="center",
                        size_hint=(None, None), size=(width, height))
    rail.add_widget(SyncDot())
    return rail


def refresh_sync_dots(state: str) -> None:
    """Update every live dot (dead refs vanish from the WeakSet)."""
    for dot in list(_SYNC_DOTS):
        try:
            dot.refresh(state)
        except ReferenceError:
            pass


class Medallion(AnchorLayout):
    """Light disc behind a chess piece so black pieces read on paper UI.

    Pre-rendered PNG (see scripts/render_circles.py): the disc edge and
    its soft drop shadow are supersampled at 4x, so the circle stays
    smooth on every GL backend — no vector aliasing, no multisample
    dependency. The art is inset to ~3/4 of the disc.
    """

    def __init__(self, source: str, size: int = 88,
                 ring_width: float = 3, **kwargs) -> None:
        super().__init__(anchor_x="center", anchor_y="center",
                         size_hint=(None, None), size=(size, size), **kwargs)
        from .theme import icon_png

        disc = icon_png("disc-ring" if ring_width > 0 else "disc", 256)
        self.add_widget(Image(source=disc, size_hint=(None, None),
                              size=(size, size)))
        art = int(size * 0.75)
        self.add_widget(Image(source=source, size_hint=(None, None),
                              size=(art, art)))


class Tile(ButtonBehavior, BoxLayout):
    """Big rounded touch target with press flash + optional icon + label.

    Text defaults to DejaVuSans: it covers every symbol we use
    (arrows, check mark, warning sign, chess glyphs). Kivy has no
    font fallback, so Oswald/SpaceGrotesk/ChakraPetch are headings-only.

    icon=  small action glyph (fixed height, centered, never stretched).
    piece= (white, kind) chess piece shown on a light Medallion.

    Clicking and scrolling are separate things: a touch that moved more
    than TAP_SLOP is a drag — it scrolls, and its release never fires the
    tap (the scroll-vs-click complaint on the scrolling grids).
    """

    _down_pos: tuple[float, float] | None = None
    TAP_SLOP_SQ = 30 * 30  # px² — matches the ScrollView's scroll_distance

    def __init__(
        self,
        text: str = "",
        icon: str | None = None,
        piece: tuple | None = None,
        disc: str = COLORS["white_sq"],
        font_size: int = 26,
        font_name: str = "DejaVuSans",
        bg: str = COLORS["panel"],
        bg_down: str = COLORS["accent"],
        fg: str = COLORS["ink"],
        icon_size: int = 40,
        flex_icon: bool = False,
        medallion: bool = True,
        on_tap=None,
        **kwargs,
    ) -> None:
        super().__init__(orientation="vertical", **kwargs)
        self._bg = bg
        self._bg_down = bg_down
        self._on_tap = on_tap
        self._down_pos = None  # touch-down position: tap vs scroll judge
        self._slopped = False  # this press was a drag — swallow its tap
        # Comic cut-out: solid ink drop shadow behind the card, both drawn
        # INSIDE the widget bounds so edge tiles never clip in the ScrollView.
        # The card sits 3px up-left; the ink peeks at right/bottom.
        # No outline border: shadow only, per the avatar cut-out style.
        with self.canvas.before:
            Color(*_hex(COLORS["line"]))
            self._shadow = RoundedRectangle(radius=[RADIUS])
            self._col = Color(*_hex(bg))
            self._rect = RoundedRectangle(radius=[RADIUS])
        self.bind(pos=self._sync, size=self._sync)
        if piece is not None:
            from .theme import piece_png

            white, kind = piece
            if medallion:
                wrap = BoxLayout(size_hint=(1, None), height=icon_size + 16)
                wrap.add_widget(BoxLayout())  # centering spacer
                wrap.add_widget(Medallion(piece_png(white, kind, 128),
                                          size=icon_size + 16))
                wrap.add_widget(BoxLayout())
                self.add_widget(wrap)
            else:
                # Bare piece art, no disc: the PNG draws straight on the card.
                self.add_widget(Image(source=piece_png(white, kind, 128),
                                      size_hint=(1, 1)))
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
        # All drawing stays inside (x, y, w, h): nothing overhangs, so
        # first/last-column tiles keep full edges at the screen sides.
        self._shadow.pos = self.pos
        self._shadow.size = self.size
        self._rect.pos = (self.x, self.y + 3)
        self._rect.size = (self.width - 3, self.height - 3)

    def _flash(self, *_):
        self._col.rgb = _hex(self._bg_down if self.state == "down" else self._bg)

    def on_touch_down(self, touch):
        if self.collide_point(*touch.pos):
            self._down_pos = (touch.x, touch.y)
        return super().on_touch_down(touch)

    def on_touch_up(self, touch):
        if self._down_pos is not None:
            dx = touch.x - self._down_pos[0]
            dy = touch.y - self._down_pos[1]
            self._down_pos = None
            if dx * dx + dy * dy > self.TAP_SLOP_SQ:
                # Dragged past the slop: that was a scroll, never a click.
                # Kivy's own machinery still resets the press; on_release
                # swallows the tap.
                self._slopped = True
        return super().on_touch_up(touch)

    def on_press(self):
        self._slopped = False  # every fresh press starts clean

    def on_release(self):
        if self._slopped:
            self._slopped = False
            return
        if self._on_tap is not None:
            cb, delay = (self._on_tap, 0) if not isinstance(self._on_tap, tuple) else self._on_tap
            if delay:
                Clock.schedule_once(lambda _dt: cb(), delay)
            else:
                cb()


def accent_bar(height: int = 4) -> BoxLayout:
    """Thin orange rule under headers — the avatar kicker underline."""
    from kivy.uix.widget import Widget

    bar = BoxLayout(size_hint=(1, None), height=height)
    with bar.canvas:
        Color(*_hex(COLORS["accent"]))
        from kivy.graphics import Rectangle

        rect = Rectangle()
    bar.bind(pos=lambda *_: (setattr(rect, "pos", bar.pos), setattr(rect, "size", bar.size)))
    bar.bind(size=lambda *_: (setattr(rect, "pos", bar.pos), setattr(rect, "size", bar.size)))
    bar.add_widget(Widget())
    return bar


def paper_root(orientation="vertical", padding=10, spacing=8) -> BoxLayout:
    """Screen content box painted paper-white on its OWN canvas.

    Every screen builds from this so the light theme is drawn by the
    screen itself — not just the window behind it. That keeps ink text
    readable on the device and makes screenshots show the true colors.
    """
    from kivy.graphics import Rectangle

    root = BoxLayout(orientation=orientation, padding=padding, spacing=spacing)
    with root.canvas.before:
        Color(*_hex(COLORS["base"]))
        bg = Rectangle(pos=root.pos, size=root.size)
    root.bind(pos=lambda *_: setattr(bg, "pos", root.pos),
              size=lambda *_: setattr(bg, "size", root.size))
    return root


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
            Color(*_hex(COLORS["accent"]), 0.35)
            self._halo = Line(circle=(0, 0, 1, 90, 450),
                              width=9, cap="round")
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
        self._halo.circle = (cx, cy, r, 90 - 360 * self._frac, 90)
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


def hero_card(medallion_source: str, san_text: str,
              sub_text: str) -> BoxLayout:
    """MEYCHESS PLAYS hero: bare piece art + centered SAN + sub.

    The title lives in the owning screen's top bar (centered between nav
    and ring); the piece shows with no disc or ring so the art speaks.
    Both screens build from this so the piece sits dead-center in exactly
    the same place; only surrounding bars and rare warning lines differ.
    """
    root = paper_root()
    from kivy.uix.image import Image as _Image

    # Bare disc, no ring border: the white circle sets off the piece art
    # while the tile shadow style stays border-free everywhere.
    med_wrap = AnchorLayout(anchor_x="center", anchor_y="center",
                            size_hint=(1, None), height=100)
    med_wrap.add_widget(Medallion(medallion_source, size=96, ring_width=0))
    root.add_widget(med_wrap)
    san = Label(text=san_text, font_size=48, font_name="Oswald-Bold",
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
