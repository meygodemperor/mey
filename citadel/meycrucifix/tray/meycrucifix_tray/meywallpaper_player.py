#!/usr/bin/env python3
"""Single-window Transcend wallpaper: a DESKTOP-layer WebKit view.

Usage: meywallpaper_player.py <url> <data-dir>

* DESKTOP type hint, fullscreen on the primary monitor: the taskbar, top
  bar and icons render above it, and pointer events reach the page.
* Persistent WebsiteDataManager under <data-dir>: cookies live on disk, so
  killing the player (game pause, manual off, reboot) never logs out.
* Exits cleanly on SIGTERM/SIGINT so the tray can own its lifecycle with
  plain process supervision — no D-Bus, no config files, no server.

Only the ?wallpaper=1 page mode is wallpaper-specific (a 66px taskbar
strip); everything else is the normal site.
"""
from __future__ import annotations

import os
import signal
import sys
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
gi.require_version("WebKit2", "4.1")
from gi.repository import Gdk, Gio, Gtk, WebKit2  # noqa: E402

APP_ID = "com.mey.meywallpaper.player"


class MeyWallpaperApp(Gtk.Application):
    def __init__(self, url: str, data_dir: str) -> None:
        super().__init__(
            application_id=APP_ID, flags=Gio.ApplicationFlags.FLAGS_NONE
        )
        self.url = url
        self.data_dir = data_dir
        self.keep_wallpaper = "wallpaper=1" in (
            urlsplit(url).query.split("&")
        )
        self.window: Gtk.ApplicationWindow | None = None

    def do_startup(self) -> None:
        Gtk.Application.do_startup(self)

    def do_activate(self) -> None:
        display = Gdk.Display.get_default()
        monitor = display.get_primary_monitor() or display.get_monitor(0)
        rect = monitor.get_geometry()
        os.makedirs(self.data_dir, exist_ok=True)
        manager = WebKit2.WebsiteDataManager(
            base_data_directory=self.data_dir,
            base_cache_directory=os.path.join(self.data_dir, "cache"),
        )
        context = WebKit2.WebContext.new_with_website_data_manager(manager)
        # Belt and suspenders: cookies must survive process death, or every
        # game pause logs out. The data manager persists website data, and
        # this pins the cookie jar to SQLite explicitly.
        context.get_cookie_manager().set_persistent_storage(
            os.path.join(self.data_dir, "cookies.sqlite"),
            WebKit2.CookiePersistentStorage.SQLITE,
        )
        view = WebKit2.WebView.new_with_context(context)
        window = Gtk.ApplicationWindow(application=self)
        window.set_type_hint(Gdk.WindowTypeHint.DESKTOP)
        window.set_skip_taskbar_hint(True)
        window.set_skip_pager_hint(True)
        window.set_size_request(rect.width, rect.height)
        window.move(rect.x, rect.y)
        window.add(view)
        view.show()
        window.show_all()
        view.connect("notify::uri", self._on_uri)
        view.load_uri(self.url)
        self.window = window

    def _on_uri(self, view: WebKit2.WebView, _pspec) -> None:
        """Keep the taskbar spacing on /transcend across in-page navigation.

        Seat pages intentionally load without it; coming back to the bare
        /transcend would lose the bottom clearance, so re-attach the flag.
        Reloading is idempotent — the flag's presence stops the loop.
        """
        if not self.keep_wallpaper:
            return
        uri = view.get_uri() or ""
        try:
            parts = urlsplit(uri)
        except ValueError:
            return
        if parts.path.rstrip("/") != "/transcend":
            return
        query = parse_qsl(parts.query, keep_blank_values=True)
        if any(key == "wallpaper" for key, _ in query):
            return
        query.append(("wallpaper", "1"))
        view.load_uri(
            urlunsplit(
                (parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment)
            )
        )


def main(argv: list[str]) -> int:
    if len(argv) != 3:
        print("usage: meywallpaper_player.py <url> <data-dir>", file=sys.stderr)
        return 2
    app = MeyWallpaperApp(argv[1], argv[2])

    def quit_app(*_args) -> None:
        app.quit()

    signal.signal(signal.SIGTERM, lambda *_: quit_app())
    signal.signal(signal.SIGINT, lambda *_: quit_app())
    return app.run([argv[0]])


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
