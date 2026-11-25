"""MeyCrucifix tray application: AppIndicator + GTK window."""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import threading

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
gi.require_version("AyatanaAppIndicator3", "0.1")
from gi.repository import AyatanaAppIndicator3, Gdk, GLib, Gtk  # noqa: E402

from .controller import Controller  # noqa: E402
from .state import Status  # noqa: E402
from .ui import MeyCrucifixWindow  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.normpath(os.path.join(HERE, "..", "assets"))

CSS = """
window.mey-tray { background-color: #12100f; }
headerbar.mey-header {
  background-color: #171311;
  background-image: none;
  border-bottom: 1px solid #2b2420;
  box-shadow: none;
  min-height: 48px;
}
headerbar.mey-header .title {
  color: #f4ece2;
  font-family: "Chakra Petch";
  font-size: 13px;
  font-weight: 700;
}
headerbar.mey-header .titlebutton { color: #b9aa9c; }
headerbar.mey-header .titlebutton:hover { color: #ff6a00; }
.sidebar {
  background-color: #171311;
  border-right: 1px solid #2b2420;
  padding: 18px 12px;
}
.brand-sub {
  font-family: "Chakra Petch";
  font-size: 9px;
  letter-spacing: 2px;
  color: #9b8d80;
}
.nav { background-color: transparent; }
.nav row {
  background-color: transparent;
  background-image: none;
  box-shadow: none;
  border-left: 3px solid transparent;
  border-radius: 1px;
  padding: 8px 10px;
}
.nav row:hover { background-color: #1d1815; }
list.nav row:selected,
list.nav row:selected:focus,
list.nav row:selected:hover {
  background-color: #221b18;
  background-image: none;
  box-shadow: none;
  border-left-color: #ff6a00;
}
.nav-label {
  font-family: "Space Grotesk";
  font-size: 14px;
  color: #b9aa9c;
}
list.nav row:selected label { color: #f4ece2; }
.content-scroll, scrolledwindow, viewport, stack { background-color: transparent; }
.page-title {
  font-family: "Chakra Petch";
  font-size: 22px;
  font-weight: 700;
  color: #f4ece2;
}
.page-sub { color: #9b8d80; font-size: 12px; }
.field-label {
  font-family: "Chakra Petch";
  font-size: 10px;
  letter-spacing: 1px;
  color: #a29386;
}
.hint { color: #9b8d80; font-size: 12px; }
.section {
  background-color: #181412;
  border: 1px solid #2b2420;
  border-radius: 2px;
  padding: 14px;
}
.section-title {
  font-family: "Chakra Petch";
  font-size: 12px;
  font-weight: 700;
  color: #f4ece2;
}
entry {
  background-color: #1b1715;
  background-image: none;
  border: 1px solid #332b26;
  border-radius: 2px;
  color: #f4ece2;
  padding: 7px 9px;
}
entry:focus { border-color: #ff6a00; }
entry:disabled { color: #6c6057; }
textview.pin-view {
  background-color: #1b1715;
  color: #f4ece2;
  border: 1px solid #332b26;
  border-radius: 2px;
  padding: 6px 8px;
}
textview.pin-view text {
  background-color: #1b1715;
  color: #f4ece2;
}
textview.pin-view:focus { border-color: #ff6a00; }
button {
  background-color: #1b1715;
  background-image: none;
  border: 1px solid #3a322c;
  border-radius: 2px;
  box-shadow: none;
  color: #f4ece2;
  padding: 7px 14px;
  text-shadow: none;
}
button:hover { border-color: #ff6a00; }
button:disabled { color: #6c6057; border-color: #2b2420; }
button.primary {
  background-color: #ff6a00;
  border-color: #ff6a00;
}
button.primary label { color: #160d0c; font-weight: 700; }
button.primary:hover { background-color: #ff7d1a; }
button.chip { padding: 5px 9px; font-size: 12px; border-color: #3a322c; }
button.chip:hover { border-color: #ff6a00; }
combobox button, spinbutton {
  background-color: #1b1715;
  background-image: none;
  border: 1px solid #332b26;
  border-radius: 2px;
  color: #f4ece2;
}
list.results { background-color: transparent; }
list.results row {
  background-color: #1b1715;
  border: 1px solid #2b2420;
  border-radius: 2px;
  margin-bottom: 4px;
  padding: 6px 8px;
}
list.results row:hover { border-color: #ff6a00; }
.result-label { color: #f4ece2; font-size: 13px; }
expander title { color: #b9aa9c; }
separator { background-color: #2b2420; }
.toast {
  border-top: 1px solid #2b2420;
  color: #b9aa9c;
  font-size: 12px;
  padding: 7px 14px;
}
.toast.error { color: #ff5a4d; }
.toast.ok { color: #9b8d80; }
.status-dot { font-size: 17px; }
.status-label {
  color: #f4ece2;
  font-family: "Chakra Petch";
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 1px;
}
.status-viewers { color: #9b8d80; font-size: 11px; }
.cam-state {
  font-family: "Chakra Petch";
  font-size: 20px;
  font-weight: 700;
}
.cam-open { color: #ff6a00; }
.cam-closed { color: #9b8d80; }
.cam-unknown { color: #f2b705; }
.device-code {
  color: #ff6a00;
  font-family: "Chakra Petch";
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 3px;
}
label.ok { color: #7bd88f; }
label.error { color: #ff5a4d; }
label.warn { color: #f2b705; }
label.muted { color: #9b8d80; }
"""


class MeyCrucifixApp(Gtk.Application):
    def __init__(self) -> None:
        super().__init__(application_id="com.mey.meycrucifix.tray")
        self._controller: Controller | None = None
        self._window: MeyCrucifixWindow | None = None
        self._indicator = None
        self._menu = None
        self._payload: dict = {}
        self._started = False
        self._quitting = False
        self._menu_key = None

    # ---- lifecycle ----------------------------------------------------
    def do_startup(self) -> None:
        Gtk.Application.do_startup(self)
        provider = Gtk.CssProvider()
        provider.load_from_data(CSS.encode("utf-8"))
        screen = Gdk.Screen.get_default()
        if screen is not None:
            Gtk.StyleContext.add_provider_for_screen(
                screen, provider, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
            )
        import signal

        signal.signal(signal.SIGTERM, lambda *_: GLib.idle_add(self.quit))
        signal.signal(signal.SIGINT, lambda *_: GLib.idle_add(self.quit))

    def do_activate(self) -> None:
        # A second `run.py` is just a request to keep the tray alive; it must
        # not build a controller (its shutdown would stop the stream) and must
        # not pop the GUI. The GUI opens only from the tray's Settings item.
        if self.get_is_remote():
            return
        if self._started:
            return

        self._controller = Controller(assets_dir=ASSETS)
        self._controller.listener = self._on_event
        self._window = MeyCrucifixWindow(self, self._controller, ASSETS)
        self._build_indicator()
        self._controller.start_runtime()
        self._started = True
        self.hold()
        if self._controller.twitch_connected():
            GLib.idle_add(self._window.load_channel)
        # Deliberately do not present the window. It stays hidden until the
        # tray menu's Settings… item calls present_tab().

    def do_shutdown(self) -> None:
        if self._controller is not None:
            self._controller.shutdown(stop_stream=not self._quitting)
        Gtk.Application.do_shutdown(self)

    # ---- indicator ----------------------------------------------------
    def _build_indicator(self) -> None:
        self._indicator = AyatanaAppIndicator3.Indicator.new(
            "meycrucifix-tray",
            "meycrucifix-disc-offline",
            AyatanaAppIndicator3.IndicatorCategory.APPLICATION_STATUS,
        )
        self._indicator.set_icon_theme_path(ASSETS)
        self._indicator.set_title("MeyCrucifix")
        self._indicator.set_status(AyatanaAppIndicator3.IndicatorStatus.ACTIVE)
        self._indicator.set_menu(self._build_menu())

    def _indicator_icon(self, name: str, description: str) -> None:
        if self._indicator is not None:
            self._indicator.set_icon_full(name, description)

    def _build_menu(self) -> Gtk.Menu:
        payload = self._payload or {}
        status: Status = payload.get("status") or Status("offline", "Starting")
        pi = payload.get("pi") or {}
        reachable = bool(payload.get("reachable"))
        feeds = payload.get("feeds") or {}
        camera = payload.get("camera") or {}
        game = payload.get("game") or {}

        menu = Gtk.Menu()

        def add_label(text: str, sensitive: bool = False) -> Gtk.MenuItem:
            item = Gtk.MenuItem(label=text)
            item.set_sensitive(sensitive)
            menu.append(item)
            return item

        headline = status.label
        if status.state == "live" and status.viewers_text:
            headline += " · " + status.viewers_text
        status_item = add_label(headline)
        status_item.set_tooltip_text(status.detail)
        if status.state == "failing" or not reachable:
            add_label(status.detail, False)

        if not reachable:
            add_label("Pi unreachable", False)
        elif status.state == "offline" and not pi.get("key_set"):
            add_label("No stream key", False)
        add_label("Camera: %s" % {"open": "open", "closed": "shuttered"}.get(camera.get("state"), "unknown"), False)
        if feeds.get("screen"):
            screen_text = "Screen: streaming"
        elif feeds.get("screen_pause"):
            screen_text = "Screen: paused (%s)" % feeds.get("screen_pause")
        else:
            screen_text = "Screen: offline"
        add_label(screen_text, False)
        if game.get("name"):
            add_label("Game: %s" % game["name"], False)
        wall = payload.get("wallpaper") or {}
        if wall.get("running"):
            add_label("Wallpaper: on — Transcend", False)
        elif wall.get("paused_for_game"):
            add_label("Wallpaper: paused (%s)" % wall["paused_for_game"], False)
        elif wall.get("enabled"):
            add_label("Wallpaper: starting…", False)
        else:
            add_label("Wallpaper: off", False)

        menu.append(Gtk.SeparatorMenuItem())

        if not reachable:
            item = Gtk.MenuItem(label="Connection settings…")
            item.connect("activate", lambda *_: self._open("connection"))
            menu.append(item)
        elif status.state == "offline" and not pi.get("key_set"):
            item = Gtk.MenuItem(label="Add stream key…")
            item.connect("activate", lambda *_: self._open("twitch"))
            menu.append(item)
        elif status.state == "offline":
            item = Gtk.MenuItem(label="Go live")
            item.connect("activate", lambda *_: self._menu_start())
            menu.append(item)
        else:
            item = Gtk.MenuItem(label="Stop stream")
            item.connect("activate", lambda *_: self._menu_stop())
            menu.append(item)

        wall_enabled = bool((payload.get("wallpaper") or {}).get("enabled", False))
        wallpaper_item = Gtk.MenuItem(
            label="Turn wallpaper off" if wall_enabled else "Turn wallpaper on"
        )
        wallpaper_item.connect(
            "activate", lambda *_: self._menu_wallpaper_toggle(wall_enabled)
        )
        menu.append(wallpaper_item)

        item = Gtk.MenuItem(label="Settings…")
        item.connect("activate", lambda *_: self._open())
        menu.append(item)

        if reachable:
            preview = Gtk.MenuItem(label="Open stage preview")
            preview.connect("activate", lambda *_: self._controller.open_preview())
            menu.append(preview)

        menu.append(Gtk.SeparatorMenuItem())
        quit_item = Gtk.MenuItem(label="Quit")
        quit_item.connect("activate", lambda *_: self._quit())
        menu.append(quit_item)
        menu.show_all()
        self._menu = menu
        return menu

    def _refresh_indicator(self, force: bool = False) -> None:
        payload = self._payload
        if not payload or self._indicator is None:
            return
        status: Status = payload["status"]
        self._indicator_icon(status.icon, status.label)
        title = "MeyCrucifix — " + status.detail
        if status.state == "live" and status.viewers_text:
            title += " · " + status.viewers_text
        self._indicator.set_title(title)
        key = (
            status.state,
            status.detail,
            bool(payload.get("reachable")),
            (payload.get("pi") or {}).get("key_set"),
            (payload.get("feeds") or {}).get("screen"),
            (payload.get("feeds") or {}).get("webcam"),
            (payload.get("camera") or {}).get("state"),
            (payload.get("game") or {}).get("slug"),
            bool((payload.get("wallpaper") or {}).get("enabled")),
            bool((payload.get("wallpaper") or {}).get("running")),
            (payload.get("wallpaper") or {}).get("paused_for_game"),
        )
        if force or key != self._menu_key:
            self._menu_key = key
            self._indicator.set_menu(self._build_menu())

    # ---- controller events -------------------------------------------
    def _on_event(self, event: str, payload: dict) -> None:
        GLib.idle_add(self._apply_event, event, payload)

    def _apply_event(self, event: str, payload: dict) -> bool:
        if event == "status":
            self._payload = payload
            if self._window is not None:
                self._window.apply_status(payload)
            self._refresh_indicator()
        elif event == "action":
            message = str(payload.get("message") or "")
            ok = bool(payload.get("ok"))
            if self._window is not None:
                self._window.toast(message, error=not ok)
            if payload.get("focus"):
                self._open(str(payload["focus"]))
            if not ok and self._window is not None and not self._window.get_visible():
                self._notify("MeyCrucifix", message)
            self._refresh_indicator(force=True)
        elif event == "camera":
            if self._window is not None:
                self._window.apply_camera(payload.get("snapshot") or {}, payload.get("state"))
        elif event == "feeds":
            if self._window is not None:
                self._window.apply_feeds(payload)
            self._refresh_indicator(force=True)
        elif event == "game":
            if self._window is not None and self._controller.twitch_connected():
                self._window.load_channel()
            self._refresh_indicator(force=True)
        elif event == "wallpaper":
            self._refresh_indicator(force=True)
        return False

    def _open(self, tab: str | None = None) -> None:
        if self._window is None:
            return
        if tab is None:
            tab = "stream" if self._controller.twitch_connected() else "twitch"
        self._window.present_tab(tab)

    def _menu_start(self) -> None:
        threading.Thread(target=self._controller.start_stream, args=("manual",), daemon=True).start()

    def _menu_stop(self) -> None:
        threading.Thread(target=self._controller.stop_stream, args=("manual",), daemon=True).start()

    def _menu_wallpaper_toggle(self, currently_enabled: bool) -> None:
        enabled = not currently_enabled

        def worker() -> None:
            self._controller.set_wallpaper_enabled(enabled)

        threading.Thread(target=worker, daemon=True).start()

    def _notify(self, title: str, body: str) -> None:
        if not shutil.which("notify-send"):
            return
        try:
            subprocess.Popen(
                ["notify-send", "-a", "MeyCrucifix", title, body],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        except OSError:
            pass

    def _quit(self) -> None:
        if self._quitting:
            return
        self._quitting = True
        if self._indicator is not None:
            self._indicator.set_status(AyatanaAppIndicator3.IndicatorStatus.PASSIVE)

        def worker():
            try:
                self._controller.shutdown(stop_stream=True)
            finally:
                GLib.idle_add(self.quit)

        threading.Thread(target=worker, daemon=True).start()


def main(argv: list[str] | None = None) -> int:
    app = MeyCrucifixApp()
    return app.run(argv if argv is not None else sys.argv)
