"""The GTK settings window."""
from __future__ import annotations

import os
import threading
import time
import urllib.parse
import webbrowser

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
from gi.repository import Gdk, GdkPixbuf, GLib, Gtk  # noqa: E402

from .camera import CLOSED, OPEN, UNKNOWN  # noqa: E402
from .state import Status  # noqa: E402
from .twitch import (  # noqa: E402
    DeviceDenied,
    DeviceExpired,
    DevicePending,
    DeviceSlowDown,
    TwitchError,
)

LANGUAGES = [
    ("en", "English"),
    ("de", "Deutsch"),
    ("fr", "Français"),
    ("es", "Español"),
    ("pt", "Português"),
    ("it", "Italiano"),
    ("nl", "Nederlands"),
    ("pl", "Polski"),
    ("ru", "Русский"),
    ("ja", "日本語"),
    ("ko", "한국어"),
    ("zh", "中文"),
    ("other", "Other"),
]

# Ids from Helix /search/categories. The quick picks cover the usual
# non-game stream types; anything else (a specific game) is searchable.
QUICK_CATEGORIES = [
    ("Software and Game Development", "1469308723"),
    ("Just Chatting", "509658"),
    ("Science & Technology", "509670"),
    ("Games + Demos", "66082"),
    ("Art", "509660"),
    ("Music", "26936"),
]

CHIMES = [
    ("soft", "Soft chime"),
    ("bell", "Bell"),
    ("marimba", "Marimba"),
    ("blip", "Blip"),
    ("custom", "Custom…"),
]


def _label(text: str, cls: str = "", xalign: float = 0.0, wrap: bool = False) -> Gtk.Label:
    widget = Gtk.Label(label=text, xalign=xalign)
    if cls:
        widget.get_style_context().add_class(cls)
    if wrap:
        widget.set_line_wrap(True)
        widget.set_max_width_chars(52)
    return widget


def _field(title: str, widget: Gtk.Widget, hint: str = "") -> Gtk.Box:
    box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=5)
    box.pack_start(_label(title, "field-label"), False, False, 0)
    box.pack_start(widget, False, False, 0)
    if hint:
        box.pack_start(_label(hint, "hint", wrap=True), False, False, 0)
    return box


def _page(title: str, subtitle: str = "") -> tuple[Gtk.Box, Gtk.Box]:
    outer = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
    outer.set_margin_top(26)
    outer.set_margin_bottom(26)
    outer.set_margin_start(30)
    outer.set_margin_end(30)
    outer.pack_start(_label(title, "page-title"), False, False, 0)
    if subtitle:
        outer.pack_start(_label(subtitle, "page-sub", wrap=True), False, False, 0)
    content = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=16)
    content.set_margin_top(20)
    outer.pack_start(content, False, False, 0)
    return outer, content


class MeyCrucifixWindow(Gtk.ApplicationWindow):
    def __init__(self, app: Gtk.Application, controller, assets_dir: str) -> None:
        super().__init__(application=app, title="MeyCrucifix")
        self.controller = controller
        self.assets_dir = assets_dir
        self._status: Status | None = None
        self._pi_state: dict | None = None
        self._feeds: dict = {}
        self._game_id = ""
        self._pending_key = ""
        self._search_source = 0
        self._toast_source = 0
        self._device_dialog = None
        self._device_cancel = None
        self._channel_loaded = False
        self._chat_save_source = 0
        self._syncing_wallpaper = False

        self.get_style_context().add_class("mey-tray")
        self.set_keep_above(True)
        self.set_default_size(
            int(controller.config["window"]["width"]),
            int(controller.config["window"]["height"]),
        )
        self.set_size_request(760, 540)
        icon_path = os.path.join(assets_dir, "eye-large.png")
        if os.path.exists(icon_path):
            try:
                self.set_icon_from_file(icon_path)
            except GLib.Error:
                pass

        self._build_header()
        self._build_body()
        self.connect("delete-event", self._on_close)
        self.connect("destroy", lambda *_: None)
        self.update_twitch_state()

    # ---- chrome -------------------------------------------------------
    def _build_header(self) -> None:
        header = Gtk.HeaderBar()
        header.set_show_close_button(True)
        header.set_title("MeyCrucifix")
        header.get_style_context().add_class("mey-header")

        status_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        status_box.set_margin_start(6)
        self.status_dot = Gtk.Label(label="●")
        self.status_dot.get_style_context().add_class("status-dot")
        self.status_text = _label("Offline", "status-label")
        self.viewer_text = _label("", "status-viewers")
        status_box.pack_start(self.status_dot, False, False, 0)
        status_box.pack_start(self.status_text, False, False, 0)
        status_box.pack_start(self.viewer_text, False, False, 0)
        header.pack_start(status_box)

        self.go_button = Gtk.Button(label="Go live")
        self.go_button.get_style_context().add_class("primary")
        self.go_button.set_size_request(130, -1)
        self.go_button.connect("clicked", self._on_go)
        header.pack_end(self.go_button)

        self.set_titlebar(header)

    def _build_body(self) -> None:
        body = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=0)

        sidebar = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12)
        sidebar.get_style_context().add_class("sidebar")
        sidebar.set_size_request(184, -1)

        eye_path = os.path.join(self.assets_dir, "eye-large.png")
        if os.path.exists(eye_path):
            pixbuf = GdkPixbuf.Pixbuf.new_from_file_at_scale(eye_path, 92, 92, True)
            eye = Gtk.Image.new_from_pixbuf(pixbuf)
            eye.set_margin_top(10)
            eye.set_halign(Gtk.Align.CENTER)
            sidebar.pack_start(eye, False, False, 0)
        sidebar.pack_start(_label("Stream control", "brand-sub", xalign=0.5), False, False, 0)

        self.nav = Gtk.ListBox()
        self.nav.get_style_context().add_class("nav")
        self.nav.set_selection_mode(Gtk.SelectionMode.SINGLE)
        self.nav.connect("row-selected", self._on_nav)
        self._nav_rows: dict[str, Gtk.ListBoxRow] = {}
        for name, title in (
            ("stream", "Stream"),
            ("wallpaper", "Wallpaper"),
            ("twitch", "Twitch"),
            ("camera", "Camera"),
            ("connection", "Connection"),
        ):
            row = Gtk.ListBoxRow()
            row.set_name(name)
            row.add(_label(title, "nav-label", xalign=0.0))
            self.nav.add(row)
            self._nav_rows[name] = row
        sidebar.pack_start(self.nav, False, False, 0)
        body.pack_start(sidebar, False, False, 0)

        self.stack = Gtk.Stack()
        self.stack.set_transition_type(Gtk.StackTransitionType.NONE)
        self.stack.add_named(self._build_stream_page(), "stream")
        self.stack.add_named(self._build_wallpaper_page(), "wallpaper")
        self.stack.add_named(self._build_twitch_page(), "twitch")
        self.stack.add_named(self._build_camera_page(), "camera")
        self.stack.add_named(self._build_connection_page(), "connection")

        scroller = Gtk.ScrolledWindow()
        scroller.set_policy(Gtk.PolicyType.NEVER, Gtk.PolicyType.AUTOMATIC)
        scroller.get_style_context().add_class("content-scroll")
        scroller.add(self.stack)
        body.pack_start(scroller, True, True, 0)

        shell = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        shell.pack_start(body, True, True, 0)
        self.toast_label = Gtk.Label(label="", xalign=0.0)
        self.toast_label.get_style_context().add_class("toast")
        self.toast_label.set_no_show_all(True)
        self.toast_label.set_margin_start(14)
        self.toast_label.set_margin_end(14)
        self.toast_label.set_margin_top(7)
        self.toast_label.set_margin_bottom(7)
        shell.pack_start(self.toast_label, False, False, 0)
        self.add(shell)

        self.nav.select_row(self._nav_rows["stream"])

    # ---- pages --------------------------------------------------------
    def _build_stream_page(self) -> Gtk.Widget:
        page, content = _page("Stream", "Title, category, tags and the stage's pinned line.")

        self.stream_connect_hint = _label("", "hint", wrap=True)
        content.pack_start(self.stream_connect_hint, False, False, 0)

        # Keep Save visible without scrolling; the category quick picks made
        # the page taller than the window.
        save_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        self.save_stream_button = Gtk.Button(label="Save changes")
        self.save_stream_button.get_style_context().add_class("primary")
        self.save_stream_button.connect("clicked", self._on_save_stream)
        save_row.pack_start(self.save_stream_button, False, False, 0)
        self.stream_status = _label("", "hint")
        save_row.pack_start(self.stream_status, False, False, 0)
        content.pack_start(save_row, False, False, 0)

        self.title_entry = Gtk.Entry()
        self.title_entry.set_placeholder_text("Stream title")
        self.title_entry.set_max_length(140)
        self.title_entry.get_style_context().add_class("title-entry")
        content.pack_start(_field("Title", self.title_entry), False, False, 0)

        self.category_entry = Gtk.SearchEntry()
        self.category_entry.set_placeholder_text("Search categories or games…")
        self.category_entry.connect("search-changed", self._on_category_search)
        content.pack_start(_field("Category", self.category_entry), False, False, 0)
        self.category_current = _label("No category loaded", "hint", wrap=True)
        content.pack_start(self.category_current, False, False, 0)

        self.category_results = Gtk.ListBox()
        self.category_results.get_style_context().add_class("results")
        self.category_results.set_selection_mode(Gtk.SelectionMode.NONE)
        self.category_results.set_activate_on_single_click(True)
        self.category_results.connect("row-activated", self._on_category_selected)
        self.category_results.set_no_show_all(True)
        content.pack_start(self.category_results, False, False, 0)

        content.pack_start(
            _label("Type 2+ letters, or pick a quick category:", "hint", wrap=True), False, False, 0
        )
        self.quick_categories = Gtk.FlowBox()
        self.quick_categories.set_selection_mode(Gtk.SelectionMode.NONE)
        self.quick_categories.set_max_children_per_line(3)
        self.quick_categories.set_row_spacing(6)
        self.quick_categories.set_column_spacing(6)
        self.quick_categories.set_homogeneous(False)
        for name, game_id in QUICK_CATEGORIES:
            button = Gtk.Button(label=name)
            button.get_style_context().add_class("chip")
            button.connect("clicked", self._on_quick_category, name, game_id)
            self.quick_categories.add(button)
        content.pack_start(self.quick_categories, False, False, 0)

        self.language_combo = Gtk.ComboBoxText()
        for code, name in LANGUAGES:
            self.language_combo.append(code, name)
        self.language_combo.set_active_id("en")
        content.pack_start(_field("Language", self.language_combo), False, False, 0)

        self.tags_entry = Gtk.Entry()
        self.tags_entry.set_placeholder_text("tag one, tag two (max 10)")
        content.pack_start(
            _field("Tags", self.tags_entry, "Comma separated. Twitch allows up to 10, 25 characters each."),
            False,
            False,
            0,
        )

        game_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
        game_box.get_style_context().add_class("section")
        game_box.pack_start(_label("Games", "section-title"), False, False, 0)
        game_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        game_row.pack_start(
            _label("Follow the running game (Lutris + Steam)", "hint"), True, True, 0
        )
        self.game_switch = Gtk.Switch()
        self.game_switch.set_active(
            bool((self.controller.config.get("games") or {}).get("enabled", True))
        )
        self.game_switch.connect("notify::active", self._on_game_detection)
        game_row.pack_start(self.game_switch, False, False, 0)
        game_box.pack_start(game_row, False, False, 0)
        self.game_status = _label("No game detected", "hint", wrap=True)
        game_box.pack_start(self.game_status, False, False, 0)
        game_box.pack_start(
            _label(
                "While a game is running, the title becomes Playing <game> and the "
                "category switches to the matching Twitch category. Closing the game "
                "restores the title and category saved when it started. "
                "Path of Exile additionally closes background apps to free RAM "
                "and reopens the relaunchable ones when you quit.",
                "hint",
                wrap=True,
            ),
            False,
            False,
            0,
        )
        boost_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        boost_row.pack_start(_label("Path of Exile boost (close background apps)", "hint"), True, True, 0)
        self.poe_boost_switch = Gtk.Switch()
        self.poe_boost_switch.set_active(
            bool((self.controller.config.get("games") or {}).get("poe_boost", {}).get("enabled", True))
        )
        self.poe_boost_switch.connect("notify::active", self._on_poe_boost)
        boost_row.pack_start(self.poe_boost_switch, False, False, 0)
        game_box.pack_start(boost_row, False, False, 0)
        content.pack_start(game_box, False, False, 0)

        pin_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
        pin_box.get_style_context().add_class("section")
        pin_box.pack_start(_label("Pinned message", "section-title"), False, False, 0)
        self.pin_view = Gtk.TextView()
        self.pin_view.get_style_context().add_class("pin-view")
        self.pin_view.set_wrap_mode(Gtk.WrapMode.WORD_CHAR)
        self.pin_view.set_accepts_tab(False)
        self.pin_view.get_buffer().set_text(
            str(self.controller.config.get("pin_text") or "")
        )
        pin_scroller = Gtk.ScrolledWindow()
        pin_scroller.set_policy(Gtk.PolicyType.NEVER, Gtk.PolicyType.AUTOMATIC)
        pin_scroller.set_min_content_height(74)
        pin_scroller.add(self.pin_view)
        pin_box.pack_start(pin_scroller, False, False, 0)
        pin_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        self.save_pin_button = Gtk.Button(label="Save pinned message")
        self.save_pin_button.get_style_context().add_class("primary")
        self.save_pin_button.connect("clicked", self._on_save_pin)
        pin_row.pack_start(self.save_pin_button, False, False, 0)
        self.pin_status = _label("", "hint")
        pin_row.pack_start(self.pin_status, False, False, 0)
        pin_box.pack_start(pin_row, False, False, 0)
        pin_box.pack_start(
            _label(
                "Shown at the top of the stage chat, even when chat is empty. "
                "Use $meygateway$ where the styled MeyGateway mark should appear.",
                "hint",
                wrap=True,
            ),
            False,
            False,
            0,
        )
        content.pack_start(pin_box, False, False, 0)

        return page

    def _build_wallpaper_page(self) -> Gtk.Widget:
        page, content = _page(
            "Wallpaper",
            "Transcend as your desktop, rendered by Hidamari below your icons.",
        )

        self.wallpaper_status = _label("Off", "hint", wrap=True)
        content.pack_start(self.wallpaper_status, False, False, 0)

        enable_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        enable_row.pack_start(_label("Transcend wallpaper", "hint"), True, True, 0)
        self.wallpaper_enable_switch = Gtk.Switch()
        self.wallpaper_enable_switch.set_active(
            bool((self.controller.config.get("wallpaper") or {}).get("enabled", False))
        )
        self.wallpaper_enable_switch.connect("notify::active", self._on_wallpaper_enable)
        enable_row.pack_start(self.wallpaper_enable_switch, False, False, 0)
        content.pack_start(enable_row, False, False, 0)

        pause_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        pause_row.pack_start(_label("Pause for games", "hint"), True, True, 0)
        self.wallpaper_pause_switch = Gtk.Switch()
        self.wallpaper_pause_switch.set_active(
            bool((self.controller.config.get("wallpaper") or {}).get("auto_pause", True))
        )
        self.wallpaper_pause_switch.connect("notify::active", self._on_wallpaper_pause)
        pause_row.pack_start(self.wallpaper_pause_switch, False, False, 0)
        content.pack_start(pause_row, False, False, 0)

        spacing_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        spacing_row.pack_start(_label("Desktop spacing (?wallpaper=1)", "hint"), True, True, 0)
        self.wallpaper_spacing_switch = Gtk.Switch()
        self.wallpaper_spacing_switch.set_active(
            "wallpaper=1" in str((self.controller.config.get("wallpaper") or {}).get("url") or "")
        )
        self.wallpaper_spacing_switch.connect("notify::active", self._on_wallpaper_spacing)
        spacing_row.pack_start(self.wallpaper_spacing_switch, False, False, 0)
        content.pack_start(spacing_row, False, False, 0)

        self.wallpaper_url_entry = Gtk.Entry()
        self.wallpaper_url_entry.set_text(
            str((self.controller.config.get("wallpaper") or {}).get(
                "url", "https://meyavatar.meyempire.com/transcend"))
        )
        content.pack_start(_field("Page", self.wallpaper_url_entry), False, False, 0)

        self.wallpaper_grace_spin = Gtk.SpinButton.new_with_range(0, 111, 1)
        self.wallpaper_grace_spin.set_value(
            float((self.controller.config.get("wallpaper") or {}).get("grace_seconds", 11))
        )
        self.wallpaper_grace_spin.connect("value-changed", self._on_wallpaper_grace)
        content.pack_start(
            _field(
                "Return delay (seconds)",
                self.wallpaper_grace_spin,
                "How long after quitting a game the wallpaper waits before returning.",
            ),
            False,
            False,
            0,
        )

        row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        save_url = Gtk.Button(label="Save page")
        save_url.get_style_context().add_class("primary")
        save_url.connect("clicked", self._on_wallpaper_url_save)
        restart = Gtk.Button(label="Restart wallpaper")
        restart.connect("clicked", lambda *_: self._restart_wallpaper())
        row.pack_start(save_url, False, False, 0)
        row.pack_start(restart, False, False, 0)
        content.pack_start(row, False, False, 0)

        content.pack_start(
            _label(
                "Rendered by Hidamari as a real desktop layer — the taskbar and "
                "icons stay above it. The page is interactive: log in once and "
                "the session persists. While a game runs the player is unloaded "
                "— zero GPU/CPU while gaming — and your static GNOME background "
                "shows through. Quitting the tray leaves the wallpaper where it is.",
                "hint",
                wrap=True,
            ),
            False,
            False,
            0,
        )
        return page

    def _build_twitch_page(self) -> Gtk.Widget:
        page, content = _page("Twitch", "Used for the stream key and channel settings. Public chat needs no login.")

        self.twitch_status = _label("Not connected", "hint", wrap=True)
        content.pack_start(self.twitch_status, False, False, 0)

        row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        self.connect_button = Gtk.Button(label="Connect Twitch")
        self.connect_button.get_style_context().add_class("primary")
        self.connect_button.connect("clicked", self._on_connect)
        self.disconnect_button = Gtk.Button(label="Disconnect")
        self.disconnect_button.connect("clicked", self._on_disconnect)
        row.pack_start(self.connect_button, False, False, 0)
        row.pack_start(self.disconnect_button, False, False, 0)
        content.pack_start(row, False, False, 0)

        channel_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
        channel_box.get_style_context().add_class("section")
        channel_box.pack_start(_label("Stage chat channel", "section-title"), False, False, 0)
        self.stage_channel = _label("Stage channel: checking…", "hint", wrap=True)
        channel_box.pack_start(self.stage_channel, False, False, 0)
        self.channel_entry = Gtk.Entry()
        self.channel_entry.set_placeholder_text("meygodemperor")
        channel_box.pack_start(self.channel_entry, False, False, 0)
        channel_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        use_channel = Gtk.Button(label="Use on stage")
        use_channel.connect("clicked", self._on_use_channel)
        channel_row.pack_start(use_channel, False, False, 0)
        channel_box.pack_start(channel_row, False, False, 0)
        channel_box.pack_start(
            _label(
                "The Pi's IRC chat, live state and viewer count follow this login. "
                "Keep it equal to the Twitch account you connect.",
                "hint",
                wrap=True,
            ),
            False,
            False,
            0,
        )
        content.pack_start(channel_box, False, False, 0)

        chat_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
        chat_box.get_style_context().add_class("section")
        chat_box.pack_start(_label("Chat notifications", "section-title"), False, False, 0)
        switch_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        switch_row.pack_start(_label("Play a chime on this laptop", "hint"), True, True, 0)
        self.chat_sound_switch = Gtk.Switch()
        self.chat_sound_switch.set_active(bool(self.controller.config.get("chat", {}).get("sound", True)))
        self.chat_sound_switch.connect("notify::active", self._on_chat_sound)
        switch_row.pack_start(self.chat_sound_switch, False, False, 0)
        chat_box.pack_start(switch_row, False, False, 0)

        self.chime_combo = Gtk.ComboBoxText()
        for chime_id, label in CHIMES:
            self.chime_combo.append(chime_id, label)
        current_chime = str(self.controller.config.get("chat", {}).get("chime") or "soft")
        if current_chime not in dict(CHIMES):
            current_chime = "soft"
        self.chime_combo.set_active_id(current_chime)
        chat_box.pack_start(_field("Chime", self.chime_combo), False, False, 0)

        self.custom_sound_button = Gtk.FileChooserButton.new(
            "Choose a custom chat sound", Gtk.FileChooserAction.OPEN
        )
        audio_filter = Gtk.FileFilter()
        audio_filter.set_name("Audio files")
        for pattern in ("*.wav", "*.ogg", "*.oga", "*.mp3", "*.flac"):
            audio_filter.add_pattern(pattern)
        self.custom_sound_button.add_filter(audio_filter)
        custom_sound = str(self.controller.config.get("chat", {}).get("custom_sound") or "")
        if custom_sound and os.path.exists(custom_sound):
            self.custom_sound_button.set_filename(custom_sound)
        self.custom_sound_button.connect("file-set", self._on_custom_chime)
        chat_box.pack_start(
            _field(
                "Custom sound",
                self.custom_sound_button,
                "Used when Chime is Custom. WAV, OGG, MP3 or FLAC.",
            ),
            False,
            False,
            0,
        )
        self.chime_combo.connect("changed", self._on_chime_changed)

        self.chat_volume = Gtk.Scale.new_with_range(Gtk.Orientation.HORIZONTAL, 0, 100, 1)
        self.chat_volume.set_value(float(self.controller.config.get("chat", {}).get("volume", 0.55)) * 100)
        self.chat_volume.set_draw_value(True)
        self.chat_volume.set_value_pos(Gtk.PositionType.RIGHT)
        self.chat_volume.connect("value-changed", self._on_chat_volume)
        chat_box.pack_start(_field("Volume", self.chat_volume), False, False, 0)
        test_chime = Gtk.Button(label="Test chime")
        test_chime.connect("clicked", lambda *_: self.controller.play_chime(force=True))
        chat_box.pack_start(test_chime, False, False, 0)
        chat_box.pack_start(
            _label(
                "A short chime, at most one every 1.5 s. It plays on this laptop "
                "when a chat message arrives.",
                "hint",
                wrap=True,
            ),
            False,
            False,
            0,
        )
        content.pack_start(chat_box, False, False, 0)

        key_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        key_box.get_style_context().add_class("section")
        key_box.pack_start(_label("Stream key", "section-title"), False, False, 0)
        self.key_status = _label("Checking the stage…", "hint", wrap=True)
        key_box.pack_start(self.key_status, False, False, 0)
        self.key_entry = Gtk.Entry()
        self.key_entry.set_placeholder_text("Paste a key instead (optional)")
        self.key_entry.set_visibility(False)
        self.key_entry.set_input_purpose(Gtk.InputPurpose.PASSWORD)
        key_box.pack_start(self.key_entry, False, False, 0)
        key_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        self.fetch_key_button = Gtk.Button(label="Fetch from Twitch")
        self.fetch_key_button.connect("clicked", self._on_fetch_key)
        self.push_key_button = Gtk.Button(label="Push to stage")
        self.push_key_button.connect("clicked", self._on_push_key)
        self.push_key_button.set_sensitive(False)
        key_row.pack_start(self.fetch_key_button, False, False, 0)
        key_row.pack_start(self.push_key_button, False, False, 0)
        key_box.pack_start(key_row, False, False, 0)
        content.pack_start(key_box, False, False, 0)

        creds = Gtk.Expander(label="Twitch app credentials")
        creds.set_expanded(False)
        creds_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        creds_box.set_margin_top(10)
        self.client_id_entry = Gtk.Entry()
        self.client_id_entry.set_placeholder_text("Client ID")
        self.client_secret_entry = Gtk.Entry()
        self.client_secret_entry.set_placeholder_text("Client secret (only if the app requires it)")
        self.client_secret_entry.set_visibility(False)
        creds_box.pack_start(_field("Client ID", self.client_id_entry), False, False, 0)
        creds_box.pack_start(_field("Client secret", self.client_secret_entry), False, False, 0)
        creds_save = Gtk.Button(label="Save credentials")
        creds_save.connect("clicked", self._on_save_credentials)
        creds_box.pack_start(creds_save, False, False, 0)
        creds.add(creds_box)
        content.pack_start(creds, False, False, 0)

        content.pack_start(
            _label(
                "The device flow opens twitch.tv/activate. Reading public chat still happens "
                "anonymously on the Pi; this login is what lets the tray change the channel "
                "and fetch the current stream key.",
                "hint",
                wrap=True,
            ),
            False,
            False,
            0,
        )
        return page

    def _build_camera_page(self) -> Gtk.Widget:
        page, content = _page("Camera", "Opening the shutter starts the stream; closing it stops the stream and the camera.")

        self.cam_state = _label("Unknown", "cam-state")
        content.pack_start(self.cam_state, False, False, 0)
        self.cam_sample = _label("No frame yet", "hint", wrap=True)
        content.pack_start(self.cam_sample, False, False, 0)
        self.cam_service = _label("Webcam feed: checking…", "hint")
        content.pack_start(self.cam_service, False, False, 0)

        self.cam_threshold = Gtk.SpinButton.new_with_range(4, 80, 1)
        self.cam_threshold.set_value(float(self.controller.config["camera"]["threshold"]))
        self.cam_threshold.connect("value-changed", self._on_threshold)
        content.pack_start(
            _field(
                "Shutter threshold",
                self.cam_threshold,
                "Mean brightness (0–255) below which the camera is considered shuttered. "
                "The last sample above is the fastest way to tune it.",
            ),
            False,
            False,
            0,
        )

        row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        sample = Gtk.Button(label="Sample now")
        sample.connect("clicked", lambda *_: self.controller.watcher.poke())
        restart = Gtk.Button(label="Restart camera feed")
        restart.connect("clicked", lambda *_: self._restart_feed("webcam"))
        row.pack_start(sample, False, False, 0)
        row.pack_start(restart, False, False, 0)
        content.pack_start(row, False, False, 0)

        content.pack_start(
            _label(
                "While the shutter is closed the camera feed is stopped and the tray probes the "
                "device to notice when it opens. If the privacy LED blinks while closed, raise "
                "probe_interval in ~/.config/meycrucifix/tray.json.",
                "hint",
                wrap=True,
            ),
            False,
            False,
            0,
        )
        return page

    def _build_connection_page(self) -> Gtk.Widget:
        page, content = _page("Connection", "The Pi is the stage and encoder; the tray controls it over the LAN.")

        self.host_entry = Gtk.Entry()
        self.host_entry.set_text(str(self.controller.config["pi"]["host"]))
        content.pack_start(_field("Pi host", self.host_entry), False, False, 0)

        ports = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        self.port_spin = Gtk.SpinButton.new_with_range(1, 65535, 1)
        self.port_spin.set_value(int(self.controller.config["pi"]["port"]))
        ports.pack_start(_field("Control port", self.port_spin), True, True, 0)
        self.rtsp_spin = Gtk.SpinButton.new_with_range(1, 65535, 1)
        self.rtsp_spin.set_value(int(self.controller.config["pi"]["rtsp_port"]))
        ports.pack_start(_field("RTSP port", self.rtsp_spin), True, True, 0)
        content.pack_start(ports, False, False, 0)

        self.token_entry = Gtk.Entry()
        self.token_entry.set_text(str(self.controller.config["pi"]["token"]))
        self.token_entry.set_visibility(False)
        self.token_entry.set_input_purpose(Gtk.InputPurpose.PASSWORD)
        content.pack_start(
            _field(
                "Control token",
                self.token_entry,
                "Printed by pi/install.sh and stored at ~/.config/meycrucifix/control.token on the Pi.",
            ),
            False,
            False,
            0,
        )

        self.lease_switch = Gtk.Switch()
        self.lease_switch.set_active(bool(self.controller.config.get("lease", True)))
        lease_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        lease_row.pack_start(_field("Stop when the tray disconnects", self.lease_switch,
                                    "A 45 second lease. The stream stops if this laptop disappears."), True, True, 0)
        content.pack_start(lease_row, False, False, 0)

        row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        save = Gtk.Button(label="Save connection")
        save.get_style_context().add_class("primary")
        save.connect("clicked", self._on_save_connection)
        test = Gtk.Button(label="Test connection")
        test.connect("clicked", self._on_test_connection)
        row.pack_start(save, False, False, 0)
        row.pack_start(test, False, False, 0)
        self.connection_status = _label("", "hint", wrap=True)
        row.pack_start(self.connection_status, False, False, 0)
        content.pack_start(row, False, False, 0)

        feeds_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=8)
        feeds_box.get_style_context().add_class("section")
        feeds_box.pack_start(_label("Host feeds", "section-title"), False, False, 0)
        self.screen_feed_status = _label("Screen feed: checking…", "hint")
        self.webcam_feed_status = _label("Camera feed: checking…", "hint")
        feeds_box.pack_start(self.screen_feed_status, False, False, 0)
        feeds_box.pack_start(self.webcam_feed_status, False, False, 0)
        feed_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        screen_restart = Gtk.Button(label="Restart screen feed")
        screen_restart.connect("clicked", lambda *_: self._restart_feed("screen"))
        cam_restart = Gtk.Button(label="Restart camera feed")
        cam_restart.connect("clicked", lambda *_: self._restart_feed("webcam"))
        feed_row.pack_start(screen_restart, False, False, 0)
        feed_row.pack_start(cam_restart, False, False, 0)
        feeds_box.pack_start(feed_row, False, False, 0)
        content.pack_start(feeds_box, False, False, 0)

        preview = Gtk.Button(label="Open stage preview")
        preview.connect("clicked", lambda *_: self.controller.open_preview())
        content.pack_start(preview, False, False, 0)

        content.pack_start(
            _label(
                "The screen and webcam publishers are systemd user services. They survive a tray "
                "restart; the tray only stops the webcam around the shutter.",
                "hint",
                wrap=True,
            ),
            False,
            False,
            0,
        )
        return page

    # ---- helpers ------------------------------------------------------
    def _run(self, work, on_ok, on_error=None):
        def worker():
            try:
                value = work()
            except Exception as exc:  # noqa: BLE001
                GLib.idle_add(self._run_error, exc, on_error)
                return
            GLib.idle_add(on_ok, value)

        threading.Thread(target=worker, daemon=True).start()

    def _run_error(self, exc: Exception, handler) -> bool:
        if handler is not None:
            handler(exc)
        else:
            self.toast(str(exc), error=True)
        return False

    def toast(self, message: str, error: bool = False) -> None:
        self.toast_label.set_text(message)
        ctx = self.toast_label.get_style_context()
        ctx.remove_class("error")
        ctx.remove_class("ok")
        ctx.add_class("error" if error else "ok")
        self.toast_label.show()
        if self._toast_source:
            GLib.source_remove(self._toast_source)
        self._toast_source = GLib.timeout_add_seconds(7, self._clear_toast)

    def _clear_toast(self) -> bool:
        self.toast_label.set_text("")
        self.toast_label.hide()
        self._toast_source = 0
        return False

    def _on_nav(self, _listbox, row) -> None:
        if row is not None:
            self.stack.set_visible_child_name(row.get_name())

    def select_tab(self, name: str) -> None:
        row = self._nav_rows.get(name)
        if row is not None:
            self.nav.select_row(row)
        self.stack.set_visible_child_name(name)

    def present_tab(self, name: str | None = None) -> None:
        self.show_all()
        self.present()
        if name:
            self.select_tab(name)

    def _on_close(self, *_args) -> bool:
        self.hide()
        return True

    # ---- controller updates ------------------------------------------
    def apply_status(self, payload: dict) -> None:
        status: Status = payload["status"]
        pi = payload.get("pi")
        self._status = status
        self._pi_state = pi
        self._feeds = payload.get("feeds") or {}

        self.status_dot.set_markup('<span foreground="%s">●</span>' % status.color)
        self.status_text.set_text(status.label)
        self.status_text.set_tooltip_text(status.detail)
        self.viewer_text.set_text(status.viewers_text if status.state == "live" else "")

        offline = status.state == "offline"
        reachable = bool(payload.get("reachable"))
        has_key = bool(pi and pi.get("key_set"))
        if not reachable:
            self.go_button.set_label("Go live")
            self.go_button.set_sensitive(False)
        elif offline and not has_key:
            self.go_button.set_label("Add stream key")
            self.go_button.set_sensitive(True)
        else:
            self.go_button.set_label("Go live" if offline else "Stop stream")
            self.go_button.set_sensitive(True)

        self._apply_key_state(pi)
        self._apply_camera(payload.get("camera") or {})
        self._apply_feeds(self._feeds)
        stage_channel = str((pi or {}).get("channel") or "")
        login = self.controller.twitch_login() if self.controller.twitch_connected() else ""
        if stage_channel:
            text = "Stage channel: #%s" % stage_channel
            if login and login.lower() != stage_channel.lower():
                text += "  ·  Twitch login: #%s" % login
            self.stage_channel.set_text(text)
        else:
            self.stage_channel.set_text("Stage channel: unknown")
        if login and not self.channel_entry.get_text().strip():
            self.channel_entry.set_text(login)
        game = payload.get("game") or {}
        games_cfg = self.controller.config.get("games") or {}
        if not bool(games_cfg.get("enabled", True)):
            self.game_status.set_text("Detection off")
        elif game.get("name"):
            self.game_status.set_text("Playing: %s" % game["name"])
        else:
            self.game_status.set_text("No game detected")
        wall = payload.get("wallpaper") or {}
        self._syncing_wallpaper = True
        try:
            self.wallpaper_enable_switch.set_active(bool(wall.get("enabled", False)))
            self.wallpaper_pause_switch.set_active(bool(wall.get("auto_pause", True)))
            self.wallpaper_spacing_switch.set_active(
                "wallpaper=1" in str(wall.get("url") or "")
            )
            current_url = str(wall.get("url") or "")
            if current_url and self.wallpaper_url_entry.get_text() != current_url:
                self.wallpaper_url_entry.set_text(current_url)
        finally:
            self._syncing_wallpaper = False
        if wall.get("running"):
            self.wallpaper_status.set_text("Running — Transcend is your desktop")
        elif wall.get("paused_for_game"):
            self.wallpaper_status.set_text(
                "Paused for %s — back when you quit" % wall["paused_for_game"]
            )
        elif wall.get("enabled"):
            self.wallpaper_status.set_text("Starting…")
        else:
            self.wallpaper_status.set_text("Off")
        if payload.get("error"):
            self.connection_status.set_text(str(payload["error"]))
        else:
            self.connection_status.set_text("")

    def apply_camera(self, snapshot: dict, state: str | None = None) -> None:
        self._apply_camera(snapshot, state)

    def _apply_camera(self, snapshot: dict, state: str | None = None) -> None:
        state = state or snapshot.get("state") or UNKNOWN
        label, cls = {
            OPEN: ("Open", "cam-open"),
            CLOSED: ("Shuttered", "cam-closed"),
            UNKNOWN: ("Unknown", "cam-unknown"),
        }.get(state, ("Unknown", "cam-unknown"))
        ctx = self.cam_state.get_style_context()
        for old in ("cam-open", "cam-closed", "cam-unknown"):
            ctx.remove_class(old)
        ctx.add_class(cls)
        self.cam_state.set_text("Camera: " + label)

        mean = snapshot.get("mean")
        stddev = snapshot.get("stddev")
        source = snapshot.get("source") or "—"
        age = snapshot.get("age")
        if mean is None:
            self.cam_sample.set_text("No frame yet. " + (snapshot.get("error") or ""))
        else:
            self.cam_sample.set_text(
                "Mean %s · σ %s · %s · %ss ago" % (mean, stddev, source, age if age is not None else "?")
            )

    def apply_feeds(self, feeds: dict) -> None:
        self._feeds = feeds
        self._apply_feeds(feeds)

    def _apply_feeds(self, feeds: dict) -> None:
        screen = feeds.get("screen")
        pause = feeds.get("screen_pause")
        if screen:
            text, cls = ("Screen feed: streaming", "ok")
        elif pause:
            text, cls = ("Screen feed: paused (%s)" % pause, "warn")
        else:
            text, cls = ("Screen feed: offline", "error")
        self.screen_feed_status.set_text(text)
        self._set_label_class(self.screen_feed_status, cls)

        webcam = feeds.get("webcam")
        self.webcam_feed_status.set_text("Camera feed: publishing" if webcam else "Camera feed: stopped")
        self._set_label_class(self.webcam_feed_status, "ok" if webcam else "muted")
        self.cam_service.set_text("Webcam feed: publishing" if webcam else "Webcam feed: stopped")

    def _set_label_class(self, label: Gtk.Label, cls: str) -> None:
        ctx = label.get_style_context()
        for old in ("ok", "error", "warn", "muted", "hint"):
            ctx.remove_class(old)
        ctx.add_class(cls)

    def _apply_key_state(self, pi: dict | None) -> None:
        if self._pending_key:
            self.key_status.set_text("Fetched key ready — push it to the stage")
            return
        if not pi:
            self.key_status.set_text("Stage unreachable")
            return
        if pi.get("key_set"):
            self.key_status.set_text("Key on the stage: ending ••••%s" % (pi.get("key_tail") or ""))
        else:
            self.key_status.set_text("No key on the stage")

    # ---- go live ------------------------------------------------------
    def _on_go(self, _button) -> None:
        status = self._status
        if status is None:
            return
        if status.state == "offline":
            pi = self._pi_state or {}
            if not pi.get("key_set"):
                self.select_tab("twitch")
                self.toast("Add a Twitch stream key first", error=True)
                return
            self.controller.start_stream("manual")
        else:
            self.controller.stop_stream("manual")

    # ---- stream form --------------------------------------------------
    def update_twitch_state(self) -> None:
        connected = self.controller.twitch_connected()
        login = self.controller.twitch_login()
        if connected:
            text = "Connected as %s" % (login or "Twitch")
            if not self.controller.twitch_can_delete():
                text += "  ·  reconnect to enable spam deletion"
            self.twitch_status.set_text(text)
            self.connect_button.set_label("Reconnect")
            self.disconnect_button.set_sensitive(True)
            self.stream_connect_hint.set_text("Editing the live channel through Twitch.")
            for widget in (self.title_entry, self.category_entry, self.language_combo, self.tags_entry,
                           self.quick_categories, self.save_stream_button):
                widget.set_sensitive(True)
        else:
            self.twitch_status.set_text("Not connected")
            self.connect_button.set_label("Connect Twitch")
            self.disconnect_button.set_sensitive(False)
            self.stream_connect_hint.set_text("Connect Twitch to edit the title, category and tags.")
            for widget in (self.title_entry, self.category_entry, self.language_combo, self.tags_entry,
                           self.quick_categories, self.save_stream_button):
                widget.set_sensitive(False)
        self.client_id_entry.set_text(str(self.controller.config["twitch"].get("client_id") or ""))
        self.client_secret_entry.set_text(str(self.controller.config["twitch"].get("client_secret") or ""))
        if connected and login and not self.channel_entry.get_text().strip():
            self.channel_entry.set_text(login)

    def load_channel(self) -> None:
        if not self.controller.twitch_connected():
            return
        self.stream_status.set_text("Loading…")

        def done(data):
            self._channel_loaded = True
            self._game_id = str(data.get("game_id") or "")
            self.title_entry.set_text(str(data.get("title") or ""))
            game = str(data.get("game_name") or "")
            self.category_current.set_text("Category: %s" % game if game else "No category set")
            self.language_combo.set_active_id(str(data.get("broadcaster_language") or "en"))
            self.tags_entry.set_text(", ".join(data.get("tags") or []))
            self.stream_status.set_text("")

        def failed(exc):
            self.stream_status.set_text(str(exc))
            self.toast(str(exc), error=True)

        self._run(self.controller.twitch_channel, done, failed)

    def _on_category_search(self, entry: Gtk.SearchEntry) -> None:
        if self._search_source:
            GLib.source_remove(self._search_source)
            self._search_source = 0
        query = entry.get_text().strip()
        if len(query) < 2:
            self.category_results.set_no_show_all(True)
            self.category_results.hide()
            return
        self._search_source = GLib.timeout_add(350, self._do_category_search, query)

    def _do_category_search(self, query: str) -> bool:
        self._search_source = 0
        if not self.controller.twitch_connected():
            return False
        self._run(
            lambda: self.controller.twitch_search(query),
            self._show_category_results,
            lambda exc: self.toast(str(exc), error=True),
        )
        return False

    def _show_category_results(self, data: list) -> None:
        for child in self.category_results.get_children():
            self.category_results.remove(child)
        if not data:
            self.category_results.set_no_show_all(True)
            self.category_results.hide()
            return
        for item in data:
            row = Gtk.ListBoxRow()
            row.game_id = str(item.get("id") or "")
            row.game_name = str(item.get("name") or "")
            row.add(_label(row.game_name, "result-label"))
            self.category_results.add(row)
        self.category_results.set_no_show_all(False)
        self.category_results.show_all()

    def _on_category_selected(self, _box, row) -> None:
        self._game_id = getattr(row, "game_id", "")
        self.category_current.set_text("Category: " + getattr(row, "game_name", ""))
        self.category_entry.set_text("")
        self.category_results.hide()

    def _on_quick_category(self, _button, name: str, game_id: str) -> None:
        self._game_id = game_id
        self.category_current.set_text("Category: " + name)
        self.category_entry.set_text("")
        self.category_results.hide()

    def _on_save_stream(self, _button) -> None:
        if not self.controller.twitch_connected():
            self.select_tab("twitch")
            return
        title = self.title_entry.get_text().strip()
        if not title:
            self.toast("The stream needs a title", error=True)
            return
        tags = [part.strip() for part in self.tags_entry.get_text().split(",") if part.strip()]
        if len(tags) > 10:
            self.toast("Twitch allows at most 10 tags", error=True)
            return
        if any(len(tag) > 25 for tag in tags):
            self.toast("Each tag must be 25 characters or fewer", error=True)
            return
        language = self.language_combo.get_active_id() or "en"
        self.save_stream_button.set_sensitive(False)
        self.stream_status.set_text("Saving…")

        def done(_value):
            self.save_stream_button.set_sensitive(True)
            self.stream_status.set_text("Saved to Twitch")
            self.toast("Stream details saved")

        def failed(exc):
            self.save_stream_button.set_sensitive(True)
            self.stream_status.set_text(str(exc))
            self.toast(str(exc), error=True)

        self._run(
            lambda: self.controller.twitch_save_channel(title, self._game_id, language, tags),
            done,
            failed,
        )

    def _on_game_detection(self, switch: Gtk.Switch, _pspec) -> None:
        self.controller.set_game_detection(switch.get_active())
        self.game_status.set_text(
            "No game detected" if switch.get_active() else "Detection off"
        )

    def _on_poe_boost(self, switch: Gtk.Switch, _pspec) -> None:
        self.controller.set_poe_boost(switch.get_active())
        self.toast(
            "Path of Exile boost on — background apps close while you play"
            if switch.get_active()
            else "Path of Exile boost off"
        )

    # ---- wallpaper ----------------------------------------------------
    def _on_wallpaper_enable(self, switch: Gtk.Switch, _pspec) -> None:
        if self._syncing_wallpaper:
            return
        self.controller.set_wallpaper_enabled(switch.get_active())
        self.wallpaper_status.set_text(
            "Starting…" if switch.get_active() else "Off"
        )

    def _on_wallpaper_pause(self, switch: Gtk.Switch, _pspec) -> None:
        if self._syncing_wallpaper:
            return
        self.controller.set_wallpaper_auto_pause(switch.get_active())

    def _on_wallpaper_spacing(self, switch: Gtk.Switch, _pspec) -> None:
        if self._syncing_wallpaper:
            return
        enabled = switch.get_active()
        self.wallpaper_status.set_text("Reloading…")

        def done(result) -> None:
            ok, message = result
            self.toast(message, error=not ok)

        self._run(lambda: self.controller.set_wallpaper_spacing(enabled), done)

    def _on_wallpaper_url_save(self, _button) -> None:
        url = self.wallpaper_url_entry.get_text().strip()

        def done(result) -> None:
            ok, message = result
            self.toast(message, error=not ok)

        self._run(lambda: self.controller.set_wallpaper_url(url), done)

    def _on_wallpaper_grace(self, spin: Gtk.SpinButton) -> None:
        if self._syncing_wallpaper:
            return
        self.controller.set_wallpaper_grace(float(spin.get_value()))

    def _restart_wallpaper(self) -> None:
        self.toast("Restarting the wallpaper…")

        def done(result) -> None:
            ok, message = result
            self.toast(message, error=not ok)

        self._run(self.controller.restart_wallpaper, done)

    def _on_save_pin(self, _button) -> None:
        buffer = self.pin_view.get_buffer()
        text = buffer.get_text(buffer.get_start_iter(), buffer.get_end_iter(), False).strip()
        if not text:
            self.toast("The pinned message cannot be empty", error=True)
            return
        if len(text) > 500:
            self.toast("The pinned message must be 500 characters or fewer", error=True)
            return
        self.save_pin_button.set_sensitive(False)
        self.pin_status.set_text("Saving…")

        def done(result):
            ok, message = result
            self.save_pin_button.set_sensitive(True)
            self.pin_status.set_text(message)
            self.toast(message, error=not ok)
            if ok:
                buffer.set_modified(False)

        def failed(exc):
            self.save_pin_button.set_sensitive(True)
            self.pin_status.set_text(str(exc))
            self.toast(str(exc), error=True)

        self._run(lambda: self.controller.set_pin_text(text), done, failed)

    # ---- twitch -------------------------------------------------------
    def _on_save_credentials(self, _button) -> None:
        self.controller.set_client_credentials(
            self.client_id_entry.get_text(), self.client_secret_entry.get_text()
        )
        self.toast("Twitch app credentials saved")

    def _on_connect(self, _button) -> None:
        self.controller.set_client_credentials(
            self.client_id_entry.get_text().strip(), self.client_secret_entry.get_text().strip()
        )
        if not self.client_id_entry.get_text().strip():
            self.toast("Add the Twitch client ID first", error=True)
            return
        self.connect_button.set_sensitive(False)
        self._run(self.controller.twitch_start_device, self._show_device_dialog, self._on_twitch_error)

    def _on_twitch_error(self, exc: Exception) -> None:
        self.connect_button.set_sensitive(True)
        self.twitch_status.set_text(str(exc))
        self.toast(str(exc), error=True)

    def _show_device_dialog(self, info: dict) -> None:
        self.connect_button.set_sensitive(True)
        code = str(info.get("user_code") or "")
        uri = str(info.get("verification_uri") or "")
        interval = max(2, int(info.get("interval") or 5))
        expires = int(info.get("expires_in") or 1800)

        dialog = Gtk.Dialog(title="Connect Twitch", transient_for=self, modal=True)
        dialog.add_button("Cancel", Gtk.ResponseType.CANCEL)
        dialog.set_default_size(420, -1)
        content = dialog.get_content_area()
        content.set_spacing(12)
        content.set_margin_top(18)
        content.set_margin_bottom(18)
        content.set_margin_start(20)
        content.set_margin_end(20)
        content.pack_start(
            _label("Open twitch.tv/activate and enter this code:", "hint", wrap=True), False, False, 0
        )
        code_label = _label(code, "device-code", xalign=0.5)
        code_label.set_selectable(True)
        content.pack_start(code_label, False, False, 0)
        open_button = Gtk.Button(label="Open twitch.tv/activate")
        open_button.get_style_context().add_class("primary")
        open_button.connect("clicked", lambda *_: webbrowser.open(uri))
        content.pack_start(open_button, False, False, 0)
        spinner = Gtk.Spinner()
        spinner.start()
        content.pack_start(spinner, False, False, 0)
        status = _label("Waiting for authorization…", "hint", wrap=True)
        content.pack_start(status, False, False, 0)
        dialog.show_all()
        webbrowser.open(uri)

        cancel = threading.Event()
        self._device_dialog = dialog
        self._device_cancel = cancel

        def on_response(dlg, _response):
            cancel.set()
            self._device_dialog = None
            self._device_cancel = None
            dlg.destroy()

        dialog.connect("response", on_response)

        device_code = str(info.get("device_code") or "")

        def poll():
            deadline = time.time() + expires
            wait = interval
            while not cancel.is_set() and time.time() < deadline:
                try:
                    payload = self.controller.twitch_poll_device(device_code)
                except DevicePending:
                    pass
                except DeviceSlowDown:
                    wait += 5
                except DeviceExpired:
                    GLib.idle_add(self._device_failed, "The code expired. Try again.")
                    return
                except DeviceDenied:
                    GLib.idle_add(self._device_failed, "Authorization was denied.")
                    return
                except TwitchError as exc:
                    GLib.idle_add(self._device_failed, str(exc))
                    return
                else:
                    GLib.idle_add(self._device_success, dialog, payload)
                    return
                if cancel.wait(wait):
                    return
            if not cancel.is_set():
                GLib.idle_add(self._device_failed, "The code expired. Try again.")

        threading.Thread(target=poll, daemon=True).start()

    def _device_failed(self, message: str) -> bool:
        dialog = self._device_dialog
        if dialog is not None:
            dialog.response(Gtk.ResponseType.CANCEL)
        self._on_twitch_error(TwitchError(message))
        return False

    def _device_success(self, dialog, _payload) -> bool:
        if self._device_cancel:
            self._device_cancel.set()
        self._device_cancel = None
        if dialog is not None:
            dialog.response(Gtk.ResponseType.OK)
        self._device_dialog = None
        self.update_twitch_state()
        self.load_channel()
        self.toast("Twitch connected as %s" % (self.controller.twitch_login() or "your account"))
        return False

    def _on_disconnect(self, _button) -> None:
        self.controller.twitch_disconnect()
        self.update_twitch_state()
        self.toast("Twitch disconnected")

    def _on_use_channel(self, _button) -> None:
        channel = self.channel_entry.get_text().strip().lstrip("#").lower()
        if not channel:
            self.toast("Enter the Twitch login for the stage channel", error=True)
            return

        def done(result):
            ok, message = result
            self.toast(message, error=not ok)
            if ok:
                self.stage_channel.set_text("Stage channel: #%s" % channel)

        self._run(lambda: self.controller.set_channel(channel), done)

    def _on_fetch_key(self, _button) -> None:
        if not self.controller.twitch_connected():
            self.select_tab("twitch")
            self.toast("Connect Twitch first", error=True)
            return
        self.fetch_key_button.set_sensitive(False)
        self.key_status.set_text("Fetching the key from Twitch…")

        def done(key: str):
            self.fetch_key_button.set_sensitive(True)
            self._pending_key = key
            self.key_status.set_text("Fetched key ending ••••%s — push it to the stage" % key[-4:])
            self.push_key_button.set_sensitive(True)

        def failed(exc):
            self.fetch_key_button.set_sensitive(True)
            self.key_status.set_text(str(exc))
            self._on_twitch_error(exc)

        self._run(self.controller.twitch_fetch_key, done, failed)

    def _on_push_key(self, _button) -> None:
        key = self._pending_key or self.key_entry.get_text().strip()
        if not key:
            self.toast("Fetch or paste a stream key first", error=True)
            return
        self.push_key_button.set_sensitive(False)

        def done(result):
            ok, message = result
            self.push_key_button.set_sensitive(True)
            if not ok:
                self.toast(message, error=True)
                return
            self._pending_key = ""
            self.key_entry.set_text("")
            self.key_status.set_text(message)
            self.toast(message)

        self._run(lambda: self.controller.set_key(key), done)

    # ---- camera -------------------------------------------------------
    def _on_threshold(self, spin: Gtk.SpinButton) -> None:
        value = float(spin.get_value())
        self.controller.config["camera"]["threshold"] = value
        self.controller.watcher.set_threshold(value)
        self._save_timer()

    def _chat_args(self) -> tuple:
        return (
            self.chat_sound_switch.get_active(),
            self.chat_volume.get_value() / 100.0,
            self.chime_combo.get_active_id() or "soft",
            self.custom_sound_button.get_filename() or "",
        )

    def _on_chat_sound(self, _switch: Gtk.Switch, _pspec) -> None:
        self.controller.set_chat_sound(*self._chat_args())

    def _on_chime_changed(self, _combo: Gtk.ComboBoxText) -> None:
        self.controller.set_chat_sound(*self._chat_args())

    def _on_custom_chime(self, _button: Gtk.FileChooserButton) -> None:
        path = self.custom_sound_button.get_filename() or ""
        if path and self.chime_combo.get_active_id() != "custom":
            self.chime_combo.set_active_id("custom")
        self.controller.set_chat_sound(*self._chat_args())

    def _on_chat_volume(self, _scale: Gtk.Scale) -> None:
        if self._chat_save_source:
            GLib.source_remove(self._chat_save_source)
        self._chat_save_source = GLib.timeout_add(300, self._save_chat_settings)

    def _save_chat_settings(self) -> bool:
        self._chat_save_source = 0
        self.controller.set_chat_sound(*self._chat_args())
        return False

    def _save_timer(self) -> None:
        if getattr(self, "_save_source", 0):
            GLib.source_remove(self._save_source)
        self._save_source = GLib.timeout_add(500, self._flush_config)

    def _flush_config(self) -> bool:
        self._save_source = 0
        from . import config as config_mod

        config_mod.save(self.controller.config)
        return False

    # ---- connection ---------------------------------------------------
    def _on_save_connection(self, _button) -> None:
        try:
            port = int(self.port_spin.get_value())
            rtsp = int(self.rtsp_spin.get_value())
        except (TypeError, ValueError):
            self.toast("Ports must be numbers", error=True)
            return
        self.controller.set_connection(
            self.host_entry.get_text(),
            port,
            self.token_entry.get_text(),
            rtsp,
            self.lease_switch.get_active(),
        )
        self.toast("Connection saved")
        self._on_test_connection(None)

    def _on_test_connection(self, _button) -> None:
        self.connection_status.set_text("Testing…")

        def done(state):
            self.connection_status.set_text(
                "Reachable · up %ss · %s" % (state.get("uptime"), "live" if state.get("live") else "offline")
            )

        def failed(exc):
            self.connection_status.set_text(str(exc))
            self.toast(str(exc), error=True)

        self._run(self.controller.pi.state, done, failed)

    def _restart_feed(self, which: str) -> None:
        self.toast("Restarting the %s feed…" % ("screen" if which == "screen" else "camera"))

        def done(result):
            ok, message = result
            self.toast(("Feed restarted" if ok else message), error=not ok)

        self._run(lambda: self.controller.restart_feed(which), done)
