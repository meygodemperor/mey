#!/usr/bin/env python3
"""Single-window Transcend wallpaper: a DESKTOP-layer WebKit view.

Usage: meywallpaper_player.py <url> <data-dir>

* DESKTOP type hint, fullscreen on the primary monitor: the taskbar, top
  bar and icons render above it, and pointer events reach the page.
* Persistent WebsiteDataManager under <data-dir>: cookies live on disk, so
  killing the player (game pause, manual off, reboot) never logs out.
* Exits cleanly on SIGTERM/SIGINT so the tray can own its lifecycle with
  plain process supervision — no D-Bus, no config files, no server.

The view identifies itself to the site with the `MeyWallpaper` UA token, so
every page reserves the taskbar strip on its own — no URL param, no
per-page modes, navigation-safe.
"""
from __future__ import annotations

import os
import signal
import sys

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
gi.require_version("WebKit2", "4.1")
from gi.repository import Gdk, Gio, Gtk, WebKit2  # noqa: E402

APP_ID = "com.mey.meywallpaper.player"
# The site reserves its taskbar strip for views carrying this token.
WALLPAPER_UA_TOKEN = "MeyWallpaper/1.0"


class MeyWallpaperApp(Gtk.Application):
    def __init__(self, url: str, data_dir: str) -> None:
        super().__init__(
            application_id=APP_ID, flags=Gio.ApplicationFlags.FLAGS_NONE
        )
        self.url = url
        self.data_dir = data_dir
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
        # Spellcheck is off by default in WebKit: without this the journal
        # blocks never mark misspellings, no matter what the site asks for.
        # The hunspell/enchant dictionaries it reads are distro packages.
        try:
            context.set_spell_checking_enabled(True)
            context.set_spell_checking_languages(["en_US"])
        except Exception:  # noqa: BLE001 - plain text still loads
            pass
        # Belt and suspenders: cookies must survive process death, or every
        # game pause logs out. The data manager persists website data, and
        # this pins the cookie jar to SQLite explicitly.
        context.get_cookie_manager().set_persistent_storage(
            os.path.join(self.data_dir, "cookies.sqlite"),
            WebKit2.CookiePersistentStorage.SQLITE,
        )
        view = WebKit2.WebView.new_with_context(context)
        # Identify this view to the site: every page reserves the taskbar
        # strip for the token, so navigation never loses the spacing.
        try:
            settings = view.get_settings()
            current = settings.get_property("user-agent") or ""
            if WALLPAPER_UA_TOKEN not in current:
                settings.set_property(
                    "user-agent", (current + " " + WALLPAPER_UA_TOKEN).strip()
                )
        except Exception:  # noqa: BLE001 - spacing degrades, page still loads
            pass
        window = Gtk.ApplicationWindow(application=self)
        window.set_type_hint(Gdk.WindowTypeHint.DESKTOP)
        window.set_skip_taskbar_hint(True)
        window.set_skip_pager_hint(True)
        window.set_size_request(rect.width, rect.height)
        window.move(rect.x, rect.y)
        window.add(view)
        view.show()
        window.show_all()
        view.load_uri(self.url)
        self.window = window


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
