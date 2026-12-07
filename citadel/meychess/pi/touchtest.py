#!/usr/bin/env python3
"""Touch calibration test: 5 colored squares (4 corners + center).

Run on chesspi under the same X/kiosk geometry as MeyChess so taps
reveal the true touch mapping. Every touch is logged with Kivy window
coords to /tmp/touchtest.log and shown on screen.

Squares:
  TL = red, TR = green, CENTER = white, BL = blue, BR = yellow
"""

from __future__ import annotations

import os
import sys
import time

W, H = 480, 320


def main() -> None:
    os.environ["KIVY_WINDOW"] = "sdl2"
    os.environ["KIVY_NO_ARGS"] = "1"
    sys.argv = [sys.argv[0]]
    from kivy.config import Config

    Config.set("graphics", "width", str(W))
    Config.set("graphics", "height", str(H))
    Config.set("graphics", "position", "custom")
    Config.set("graphics", "fullscreen", "0")
    Config.set("graphics", "show_cursor", "0")

    from kivy.app import App
    from kivy.core.window import Window
    from kivy.uix.floatlayout import FloatLayout
    from kivy.uix.button import Button
    from kivy.uix.label import Label
    from kivy.graphics import Color, Rectangle

    Window.size = (W, H)
    Window.left = 0
    Window.top = 0
    Window.clearcolor = (0, 0, 0, 1)

    LOG = "/tmp/touchtest.log"

    class TouchTest(App):
        def build(self):
            try:
                os.remove(LOG)
            except OSError:
                pass
            root = FloatLayout(size=(W, H))
            with root.canvas.before:
                Color(0, 0, 0, 1)
                Rectangle(size=(W, H), pos=(0, 0))
            self.status = Label(
                text="tap a square",
                size_hint=(None, None),
                size=(180, 30),
                pos=(150, H - 30),
                font_size=16,
                halign="center",
                valign="middle",
                color=(1, 1, 1, 1),
            )
            self.status.bind(size=self.status.setter("text_size"))
            # 5 squares: (name, color, pos, size)
            squares = [
                ("TL RED", (1, 0, 0, 1), (0, 210), (150, 110)),
                ("TR GREEN", (0, 0.7, 0, 1), (W - 150, 210), (150, 110)),
                ("CENTER\nWHITE", (1, 1, 1, 1), (W / 2 - 80, H / 2 - 55), (160, 110)),
                ("BL BLUE", (0, 0.4, 1, 1), (0, 0), (150, 110)),
                ("BR YELLOW", (1, 0.9, 0, 1), (W - 150, 0), (150, 110)),
            ]
            for name, color, pos, size in squares:
                btn = Button(
                    text=name,
                    size_hint=(None, None),
                    size=size,
                    pos=pos,
                    font_size=18,
                    background_normal="",
                    background_color=color,
                    color=(0, 0, 0, 1) if "WHITE" in name or "YELLOW" in name else (1, 1, 1, 1),
                )
                btn.bind(on_press=self._make_press_cb(name))
                root.add_widget(btn)
            root.add_widget(self.status)
            Window.bind(on_touch_down=self._on_any_touch,
                        on_touch_move=self._on_down_move,
                        on_touch_up=self._on_down_up)
            with open(LOG, "a") as f:
                f.write(f"# touchtest start win={Window.size}\n")
            return root

        def _make_press_cb(self, name):
            def _cb(_btn):
                line = f"{time.time():.2f} PRESS {name}\n"
                with open(LOG, "a") as f:
                    f.write(line)
                print(line, end="", flush=True)
            return _cb

        def _show_touch(self, touch, phase):
            line = (
                f"{time.time():.2f} {phase} x={touch.x:.0f} y={touch.y:.0f} "
                f"sx={touch.sx:.3f} sy={touch.sy:.3f}\n"
            )
            with open(LOG, "a") as f:
                f.write(line)
            print(line, end="", flush=True)
            self.status.text = f"{touch.x:.0f}, {touch.y:.0f}"

        def _on_any_touch(self, _win, touch):
            self._show_touch(touch, "DOWN")
            return False

        def _on_down_move(self, _win, touch):
            self._show_touch(touch, "MOVE")
            return False

        def _on_down_up(self, _win, touch):
            self._show_touch(touch, "UP")
            return False

    TouchTest().run()


if __name__ == "__main__":
    main()
