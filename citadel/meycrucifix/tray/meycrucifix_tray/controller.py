"""The non-GUI half of the tray: polling, intent, Twitch and the shutter.

Everything here is plain Python so it can be tested without a display. The
Gtk app attaches a listener; all GUI updates are marshalled by the app, not
done from these threads.
"""
from __future__ import annotations

import http.cookiejar
import json
import os
import queue
import re
import shutil
import subprocess
import threading
import time
import traceback
import urllib.request
from typing import Callable

from . import config as config_mod
from . import perf as perf_mod
from . import wallpaper as wallpaper_mod
from .wallpaper import WallpaperController
from .camera import CLOSED, OPEN, UNKNOWN, ShutterWatcher
from .feeds import FeedController
from .games import (
    BattleNetWatcher,
    DetectedGame,
    LutrisWatcher,
    SteamWatcher,
    format_game_name,
    is_poe_game,
    pick_twitch_game,
)
from .pi import PiClient, PiError
from .state import Status, derive
from .twitch import DeviceDenied, DeviceExpired, DevicePending, DeviceSlowDown, TwitchClient, TwitchError

Event = Callable[[str, dict], None]
DEBUG_LOG = os.path.expanduser("~/.local/state/meycrucifix/tray-debug.log")

# A launch tree with no game process is normal for minutes (first-run
# shader compiles sit in the launcher), but a launch that never produces
# a game must not pin the stream title, the PoE boost or the wallpaper
# pause forever. Past this age a launcher-only match is forced to leave,
# and its PIDs are ignored for a while so the same stuck tree cannot
# immediately re-enter.
STALE_LAUNCHER_AFTER_S = 33 * 60
STALE_LAUNCHER_IGNORE_S = 66 * 60


def debug(message: str) -> None:
    try:
        os.makedirs(os.path.dirname(DEBUG_LOG), exist_ok=True)
        with open(DEBUG_LOG, "a", encoding="utf-8") as handle:
            handle.write("%s %s\n" % (time.strftime("%H:%M:%S"), message))
    except OSError:
        pass


class Controller:
    def __init__(self, assets_dir: str | None = None) -> None:
        self.config = config_mod.load()
        self.oauth = config_mod.load_oauth()
        self.assets_dir = assets_dir or ""
        self.listener: Event | None = None
        self.pi_error = ""

        self.pi = self._build_pi()
        self.twitch = self._build_twitch()
        self.feeds = self._build_feeds()

        cam = self.config["camera"]
        self.watcher = ShutterWatcher(
            device=cam["device"],
            rtsp_url=self._rtsp_cam(),
            threshold=cam["threshold"],
            probe_interval=cam["probe_interval"],
            sample_interval=cam["sample_interval"],
            on_change=self._on_shutter,
        )

        self.pi_state: dict | None = None
        self.reachable = False
        self.feed_state: dict = {"screen": False, "webcam": False, "screen_pause": ""}
        self.camera_state = UNKNOWN
        self.status = Status("offline", "Starting")
        self.intent_live = bool(self.config.get("intent_live"))
        self.intent_source = str(self.config.get("intent_source") or "none")

        self._stop = threading.Event()
        self._wake = threading.Event()
        self._poll_thread: threading.Thread | None = None
        self._last_action = 0.0
        self._last_notified = ""
        self._recovery_note = ""
        self._recover_interrupted_boost()
        self._action_lock = threading.Lock()
        self._twitch_lock = threading.Lock()
        self._screen_attempt = 0.0
        self._last_chime = 0.0
        self._pin_dirty = False
        self._feed_thread: threading.Thread | None = None
        games_cfg = self.config.get("games") or {}
        self.game_watcher = LutrisWatcher(
            db_path=str(games_cfg.get("lutris_db") or ""),
            enabled=bool(games_cfg.get("enabled", True)),
        )
        self.steam_watcher = SteamWatcher(
            enabled=bool(games_cfg.get("enabled", True)),
        )
        self.bnet_watcher = BattleNetWatcher(
            enabled=bool(games_cfg.get("enabled", True)),
        )
        self.game_active: dict = dict(self.config.get("game_active") or {})
        self.game_restore: dict = dict(self.config.get("game_restore") or {})
        self.perf_snapshot: perf_mod.PerfSnapshot | None = None
        self._game_busy = False
        self._game_retry_at = 0.0
        self._game_unverified_since: float | None = None
        self._game_stale_ignore: dict[int, float] = {}
        wall_cfg = self.config.get("wallpaper") or {}
        self.wallpaper = WallpaperController(
            url=str(wall_cfg.get("url") or wallpaper_mod.WALLPAPER_URL),
        )
        self.wallpaper_state: dict = {
            "enabled": bool(wall_cfg.get("enabled", False)),
            "running": False,
            "paused_for_game": "",
        }
        self._wallpaper_resume_at = 0.0
        self._spam_queue: queue.Queue = queue.Queue(maxsize=100)
        self._spam_thread: threading.Thread | None = None
        self._spam_notified = False
        self._chat_thread: threading.Thread | None = None
        debug("controller init intent=%s source=%s" % (self.intent_live, self.intent_source))

    # ---- construction -------------------------------------------------
    def _build_pi(self) -> PiClient:
        pi = self.config["pi"]
        return PiClient(
            host=str(pi["host"]),
            port=int(pi["port"]),
            token=str(pi["token"]),
            rtsp_port=int(pi["rtsp_port"]),
        )

    def _build_twitch(self) -> TwitchClient:
        tw = self.config["twitch"]
        return TwitchClient(
            client_id=str(tw.get("client_id") or ""),
            client_secret=str(tw.get("client_secret") or ""),
            tokens=self.oauth,
            save_tokens=self._save_oauth,
        )

    def _build_feeds(self) -> FeedController:
        feeds = self.config["feeds"]
        return FeedController(str(feeds["screen_service"]), str(feeds["webcam_service"]))

    def _save_oauth(self, tokens: dict) -> None:
        self.oauth = dict(tokens)
        config_mod.save_oauth(self.oauth)

    def _save(self) -> None:
        self.config["intent_live"] = self.intent_live
        self.config["intent_source"] = self.intent_source
        config_mod.save(self.config)

    def _rtsp_cam(self) -> str:
        pi = self.config["pi"]
        return "rtsp://%s:%d/cam" % (str(pi["host"]), int(pi["rtsp_port"]))

    # ---- lifecycle ----------------------------------------------------
    def start_runtime(self) -> None:
        self.watcher.start()
        self._poll_thread = threading.Thread(target=self._poll_loop, name="poll", daemon=True)
        self._poll_thread.start()
        self._chat_thread = threading.Thread(target=self._chat_loop, name="chat-sse", daemon=True)
        self._chat_thread.start()
        self._spam_thread = threading.Thread(target=self._spam_loop, name="spam-delete", daemon=True)
        self._spam_thread.start()
        self._feed_thread = threading.Thread(target=self._feed_watch_loop, name="feed-watch", daemon=True)
        self._feed_thread.start()

    def shutdown(self, stop_stream: bool = True) -> None:
        if stop_stream and (self.intent_live or (self.pi_state or {}).get("desired")):
            try:
                self.stop_stream("quit")
            except Exception:  # noqa: BLE001
                pass
        # Kill mode leaves nothing frozen, so a dying tray has nothing to
        # thaw: the snapshot file stays for the next start to report on.
        # The player keeps running across a tray restart, but parked desktop
        # icons must never be left behind with no tray to restore them.
        try:
            self.wallpaper.restore_desktop_icons()
        except Exception:  # noqa: BLE001
            pass
        self._stop.set()
        self._wake.set()
        self.watcher.stop()

    def _recover_interrupted_boost(self) -> None:
        """A tray killed mid-boost cannot unkill: report what was closed.

        Relaunchable apps are NOT auto-reopened here — the user may have
        reopened them by hand, and a duplicate browser is worse than a note.
        """
        path = perf_mod.snapshot_path(config_mod.STATE_DIR)
        snapshot = perf_mod.load_snapshot_file(path)
        if snapshot is None:
            return
        perf_mod.clear_snapshot_file(path)
        missing = perf_mod.unreopened_names(snapshot)
        self._recovery_note = "Interrupted PoE boost%s" % (
            (": reopen these yourself: " + ", ".join(missing)) if missing else " had nothing to reopen",
        )
        debug("game: recovered interrupted boost killed=%s" % (missing,))

    # ---- events to the GUI -------------------------------------------
    def _emit(self, event: str, payload: dict) -> None:
        if self.listener is not None:
            try:
                self.listener(event, payload)
            except Exception:  # noqa: BLE001
                pass

    # ---- polling ------------------------------------------------------
    def poll_now(self) -> None:
        self._wake.set()

    def _poll_loop(self) -> None:
        tick = 0
        while not self._stop.is_set():
            state = None
            reachable = False
            try:
                state = self.pi.state()
                reachable = True
                self.pi_error = ""
                if self._pin_dirty:
                    try:
                        self.pi.set_pin(str(self.config.get("pin_text") or ""))
                        self._pin_dirty = False
                    except PiError:
                        pass
            except PiError as exc:
                self.pi_error = str(exc)
            if state is not None:
                self.pi_state = state
            self.reachable = reachable

            if tick % 3 == 0:
                try:
                    self.feed_state = self.feeds.status()
                except Exception:  # noqa: BLE001
                    pass
                self.watcher.set_publisher_running(bool(self.feed_state.get("webcam")))
                self._ensure_screen()

            self._poll_game(tick)
            self._poll_wallpaper()
            self.status = derive(state if reachable else None, reachable)
            self._notify_transition(self.status)
            if self._recovery_note and tick == 0:
                self._notify(
                    "MeyCrucifix boost recovered",
                    self._recovery_note,
                    self.status.icon,
                )
                self._recovery_note = ""
            self._emit(
                "status",
                {
                    "status": self.status,
                    "pi": self.pi_state,
                    "reachable": self.reachable,
                    "feeds": self.feed_state,
                    "camera": self.watcher.snapshot(),
                    "game": self.game_active,
                    "wallpaper": self.wallpaper_snapshot(),
                    "intent_live": self.intent_live,
                    "intent_source": self.intent_source,
                    "error": self.pi_error,
                },
            )
            self._resume_if_needed(state, reachable)
            tick += 1
            self._wake.wait(2.0)
            self._wake.clear()

    # ---- host feed watchdog ------------------------------------------
    def _hls_sequence(self, name: str) -> int | None:
        pi = self.config.get("pi") or {}
        host = str(pi.get("host") or "")
        try:
            port = int(pi.get("hls_port", 8890))
        except (TypeError, ValueError):
            port = 8890
        if not host:
            return None
        base = "http://%s:%d/%s" % (host, port, name)
        opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
        )
        try:
            master = opener.open(base + "/index.m3u8", timeout=6).read().decode("utf-8", "replace")
            lines = [
                line.strip()
                for line in master.splitlines()
                if line.strip() and not line.startswith("#")
            ]
            if not lines:
                return None
            media_url = lines[0] if lines[0].startswith("http") else base + "/" + lines[0]
            media = opener.open(media_url, timeout=6).read().decode("utf-8", "replace")
            match = re.search(r"#EXT-X-MEDIA-SEQUENCE:(\d+)", media)
            return int(match.group(1)) if match else None
        except Exception as exc:  # noqa: BLE001 - watchdog must survive Pi restarts
            debug("feed-watch: %s HLS read failed: %s" % (name, exc))
            return None

    def _restart_feed(self, name: str, service: str) -> None:
        ok, message = self.feeds.restart(service)
        debug("feed-watch: restart %s -> %s %s" % (name, ok, message))
        if ok:
            self._wake.set()

    def _feed_watch_loop(self) -> None:
        """Restart a host publisher when its MediaMTX HLS sequence stops.

        The Pi only receives; the laptop owns the publishers. A broken screen
        pipe or a wedged webcam shows up as a frozen `#EXT-X-MEDIA-SEQUENCE`.
        This is deliberately slower than the Pi's capture watchdog: two
        identical samples at 10 s intervals, then a 60 s restart limit.
        """
        last: dict[str, tuple[int | None, float]] = {
            "screen": (None, 0.0),
            "cam": (None, 0.0),
        }
        last_restart = {"screen": 0.0, "cam": 0.0}
        while not self._stop.is_set():
            self._stop.wait(10.0)
            if self._stop.is_set() or not self.reachable:
                continue
            for name, service in (
                ("screen", self.feeds.screen_service),
                ("cam", self.feeds.webcam_service),
            ):
                if name == "screen" and self.feed_state.get("screen_pause"):
                    last[name] = (None, 0.0)
                    continue
                if name == "cam" and (
                    self.camera_state == CLOSED or not self.feed_state.get("webcam")
                ):
                    last[name] = (None, 0.0)
                    continue
                sequence = self._hls_sequence(name)
                if sequence is None:
                    continue
                now = time.monotonic()
                previous, changed = last[name]
                if sequence != previous:
                    last[name] = (sequence, now)
                    continue
                if (
                    previous is not None
                    and now - changed >= 20.0
                    and now - last_restart[name] >= 60.0
                ):
                    last_restart[name] = now
                    last[name] = (sequence, now)
                    debug(
                        "feed-watch: %s HLS stuck at %s; restarting %s"
                        % (name, sequence, service)
                    )
                    threading.Thread(
                        target=self._restart_feed,
                        args=(name, service),
                        daemon=True,
                    ).start()

    def _ensure_screen(self) -> None:
        if self.feed_state.get("screen"):
            return
        now = time.monotonic()
        if now - self._screen_attempt < 30:
            return
        self._screen_attempt = now
        threading.Thread(target=self.feeds.start, args=(self.feeds.screen_service,), daemon=True).start()

    def _resume_if_needed(self, state: dict | None, reachable: bool) -> None:
        if not self.intent_live or not reachable or state is None:
            return
        if state.get("desired"):
            return
        if time.monotonic() - self._last_action < 6:
            return
        if self.intent_source == "shutter" and self.camera_state != OPEN:
            return
        debug("resume triggered (source=%s camera=%s)" % (self.intent_source, self.camera_state))
        self.start_stream(self.intent_source if self.intent_source in ("manual", "shutter") else "manual", resume=True)

    # ---- notifications ------------------------------------------------
    def _notify(self, title: str, body: str, icon: str) -> None:
        if not shutil.which("notify-send"):
            return
        path = os.path.join(self.assets_dir, icon + ".png") if self.assets_dir else icon
        try:
            subprocess.Popen(
                ["notify-send", "-a", "MeyCrucifix", "-i", path, title, body],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        except OSError:
            pass

    def _notify_transition(self, status: Status) -> None:
        previous = self._last_notified
        self._last_notified = status.state
        if not previous or previous == status.state:
            return
        if status.state == "live":
            detail = status.viewers_text or "Live on Twitch"
            self._notify("MeyCrucifix is live", detail, status.icon)
        elif status.state == "failing":
            self._notify("MeyCrucifix stream failing", status.detail, status.icon)

    # ---- chat notifications -------------------------------------------
    def _chat_loop(self) -> None:
        """Follow the Pi's /events SSE and chime for new chat messages.

        The first stats frame ends the server's backlog replay; the tray
        primes on it, so connecting/reconnecting does not replay old messages
        as a burst of chimes.
        """
        while not self._stop.is_set():
            try:
                request = urllib.request.Request(self.pi.base + "/events")
                with urllib.request.urlopen(request, timeout=90) as response:
                    primed = False
                    for raw in response:
                        if self._stop.is_set():
                            return
                        line = raw.decode("utf-8", "replace").strip()
                        if not line.startswith("data:"):
                            continue
                        try:
                            data = json.loads(line[5:].strip())
                        except ValueError:
                            continue
                        if data.get("type") == "stats":
                            primed = True
                        elif data.get("type") == "chat" and primed:
                            self.play_chime()
                            self._emit("chat", data)
                        elif data.get("type") == "spam" and primed:
                            self._queue_spam_delete(data)
            except Exception as exc:  # noqa: BLE001 - reconnect loop
                debug("chat sse: %s" % exc)
            self._stop.wait(5)

    def play_chime(self, force: bool = False) -> None:
        chat = self.config.get("chat") or {}
        if not force and not bool(chat.get("sound", True)):
            return
        now = time.monotonic()
        if not force and now - self._last_chime < 1.5:
            return
        self._last_chime = now
        choice = str(chat.get("chime") or "soft")
        if choice == "custom":
            path = str(chat.get("custom_sound") or "")
        else:
            path = os.path.join(self.assets_dir, "chat-chime-%s.wav" % choice)
        if not path or not os.path.isfile(path):
            path = os.path.join(self.assets_dir, "chat-chime-soft.wav")
        if not os.path.isfile(path):
            return
        try:
            volume = int(max(0, min(100, float(chat.get("volume", 0.55)) * 100)))
        except (TypeError, ValueError):
            volume = 55
        if volume <= 0:
            return
        ffplay = shutil.which("ffplay")
        pwplay = shutil.which("pw-play")
        if ffplay:
            cmd = [ffplay, "-nodisp", "-autoexit", "-loglevel", "quiet", "-volume", str(volume), path]
        elif pwplay:
            cmd = [pwplay, path]
        else:
            return
        try:
            subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except OSError:
            pass

    def set_chat_sound(
        self,
        enabled: bool,
        volume: float,
        chime: str | None = None,
        custom_sound: str | None = None,
    ) -> None:
        chat = self.config.setdefault("chat", {})
        chat["sound"] = bool(enabled)
        chat["volume"] = max(0.0, min(1.0, float(volume)))
        if chime is not None:
            chat["chime"] = str(chime or "soft")
        if custom_sound is not None:
            chat["custom_sound"] = str(custom_sound or "")
        config_mod.save(self.config)

    # ---- spam moderation ---------------------------------------------
    def _queue_spam_delete(self, data: dict) -> None:
        message_id = str(data.get("id") or "").strip()
        if not message_id:
            return
        item = {
            "id": message_id,
            "nick": str(data.get("nick") or ""),
            "room_id": str(data.get("room_id") or ""),
        }
        try:
            self._spam_queue.put_nowait(item)
        except queue.Full:
            debug("spam: delete queue full, dropping %s" % message_id)

    def _spam_loop(self) -> None:
        while not self._stop.is_set():
            try:
                item = self._spam_queue.get(timeout=1.0)
            except queue.Empty:
                continue
            if self._stop.is_set():
                break
            try:
                self._delete_spam(item)
            except TwitchError as exc:
                if exc.status in (401, 403) and not self._spam_notified:
                    self._spam_notified = True
                    self._notify(
                        "MeyCrucifix spam deletion",
                        "Reconnect Twitch to allow message deletion",
                        self.status.icon,
                    )
                debug("spam: delete failed: %s" % exc)
            except Exception as exc:  # noqa: BLE001 - moderation must not kill the tray
                debug("spam: delete crashed: %s" % exc)
            finally:
                self._spam_queue.task_done()
            # Helix moderation is rate-limited; one delete per second is safe
            # and still clears a normal bot burst faster than it arrives.
            self._stop.wait(1.0)

    def _delete_spam(self, item: dict) -> None:
        message_id = str(item.get("id") or "").strip()
        if not message_id:
            return
        if not self.twitch_can_delete():
            if not self._spam_notified:
                self._spam_notified = True
                self._notify(
                    "MeyCrucifix spam deletion",
                    "Reconnect Twitch to allow message deletion",
                    self.status.icon,
                )
                debug("spam: moderator:manage:chat_messages scope is missing")
            return
        user_id = self.twitch_user_id()
        if not user_id:
            with self._twitch_lock:
                user = self.twitch.get_user()
            user_id = str(user.get("id") or "")
        if not user_id:
            raise TwitchError("Twitch user is not loaded")
        broadcaster_id = str(item.get("room_id") or user_id)
        with self._twitch_lock:
            self.twitch.delete_chat_message(broadcaster_id, user_id, message_id)
        debug("spam: deleted message %s from %s" % (message_id, item.get("nick") or "?"))

    # ---- intent -------------------------------------------------------
    def _set_intent(self, live: bool, source: str) -> None:
        if self.intent_live == live and (not live or self.intent_source == source):
            return
        debug("intent -> %s (%s)" % (live, source))
        self.intent_live = live
        self.intent_source = source
        self._save()

    def start_stream(self, source: str = "manual", resume: bool = False) -> tuple[bool, str]:
        with self._action_lock:
            debug(
                "start source=%s resume=%s intent=%s camera=%s\n%s"
                % (source, resume, self.intent_live, self.camera_state, "".join(traceback.format_stack(limit=6)))
            )
            self._last_action = time.monotonic()
            try:
                state = self.pi.state()
            except PiError as exc:
                # Keep the intent so the poll loop retries when the Pi returns.
                self._set_intent(True, source)
                self._emit("action", {"ok": False, "message": str(exc)})
                self._wake.set()
                return False, str(exc)

            if not state.get("key_set"):
                self._set_intent(False, source)
                self._emit("action", {"ok": False, "message": "Add a Twitch stream key first", "focus": "twitch"})
                self._wake.set()
                return False, "no-key"

            if self.camera_state == OPEN:
                self.feeds.set_camera(True)
            try:
                self.pi.start(lease=bool(self.config.get("lease", True)))
            except PiError as exc:
                if exc.status in (401, 403):
                    self._set_intent(False, source)
                    self._emit("action", {"ok": False, "message": "The Pi rejected the control token", "focus": "connection"})
                else:
                    self._set_intent(True, source)
                    self._emit("action", {"ok": False, "message": str(exc)})
                self._wake.set()
                return False, str(exc)

            self._set_intent(True, source)
            self._emit(
                "action",
                {"ok": True, "message": "Starting the broadcast" if not resume else "Resuming the broadcast"},
            )
            self._wake.set()
            return True, ""

    def stop_stream(self, source: str = "manual") -> tuple[bool, str]:
        with self._action_lock:
            self._last_action = time.monotonic()
            self._set_intent(False, source)
            self.feeds.set_camera(False)
            try:
                self.pi.stop()
            except PiError as exc:
                self._emit("action", {"ok": True, "message": "Stream stopped locally (%s)" % exc})
                self._wake.set()
                return True, ""
            self._emit("action", {"ok": True, "message": "Stream stopped"})
            self._wake.set()
            return True, ""

    # ---- shutter ------------------------------------------------------
    def _on_shutter(self, state: str, initial: bool) -> None:
        debug("shutter -> %s initial=%s" % (state, initial))
        self.camera_state = state
        self._emit("camera", {"state": state, "initial": initial, "snapshot": self.watcher.snapshot()})
        threading.Thread(target=self._shutter_action, args=(state, initial), daemon=True).start()

    def _shutter_action(self, state: str, initial: bool) -> None:
        if state == OPEN:
            self.feeds.set_camera(True)
            if initial:
                if self.intent_live and self.intent_source == "shutter":
                    self.start_stream("shutter", resume=True)
            else:
                self.start_stream("shutter")
        elif state == CLOSED:
            self.feeds.set_camera(False)
            if initial:
                if self.intent_live and self.intent_source == "shutter":
                    self.stop_stream("shutter")
            elif self.intent_live:
                self.stop_stream("shutter")

    # ---- connection ---------------------------------------------------
    def set_connection(self, host: str, port: int, token: str, rtsp_port: int, lease: bool) -> None:
        self.config["pi"].update(
            {"host": host.strip(), "port": int(port), "token": token.strip(), "rtsp_port": int(rtsp_port)}
        )
        self.config["lease"] = bool(lease)
        config_mod.save(self.config)
        self.pi = self._build_pi()
        self.watcher.set_rtsp(self._rtsp_cam())
        self._emit("connection", {"ok": True})
        self._wake.set()

    def set_client_credentials(self, client_id: str, client_secret: str) -> None:
        self.config["twitch"].update({"client_id": client_id.strip(), "client_secret": client_secret.strip()})
        config_mod.save(self.config)
        self.twitch = self._build_twitch()

    def preview_url(self) -> str:
        return self.pi.preview_url

    def open_preview(self) -> None:
        try:
            subprocess.Popen(["xdg-open", self.pi.preview_url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except OSError:
            pass

    # ---- stream key ---------------------------------------------------
    def set_key(self, key: str) -> tuple[bool, str]:
        try:
            result = self.pi.set_key(key)
        except PiError as exc:
            return False, str(exc)
        self._wake.set()
        return True, "Key ending %s saved to the stage" % result.get("key_tail", "")

    def set_pin_text(self, text: str) -> tuple[bool, str]:
        text = str(text or "").strip()
        if not text:
            return False, "The pinned message cannot be empty"
        if len(text) > 500:
            return False, "The pinned message must be 500 characters or fewer"
        self.config["pin_text"] = text
        config_mod.save(self.config)
        try:
            self.pi.set_pin(text)
        except PiError as exc:
            self._pin_dirty = True
            return True, "Saved on this laptop; the Pi is unreachable (%s). It will retry." % exc
        self._pin_dirty = False
        return True, "Pinned message updated on the stage"

    def set_channel(self, channel: str) -> tuple[bool, str]:
        try:
            result = self.pi.set_channel(channel)
        except PiError as exc:
            return False, str(exc)
        self._wake.set()
        return True, "Stage channel set to #%s" % result.get("channel", channel)

    # ---- twitch -------------------------------------------------------
    def twitch_connected(self) -> bool:
        return self.twitch.connected

    def twitch_can_delete(self) -> bool:
        return "moderator:manage:chat_messages" in self.twitch.scopes

    def twitch_login(self) -> str:
        return str(self.oauth.get("login") or "")

    def twitch_user_id(self) -> str:
        return str(self.oauth.get("user_id") or "")

    def twitch_validate(self) -> dict:
        with self._twitch_lock:
            payload = self.twitch.validate()
            self.twitch.get_user()
            return payload

    def twitch_start_device(self) -> dict:
        with self._twitch_lock:
            return self.twitch.device_start()

    def twitch_poll_device(self, device_code: str) -> dict:
        with self._twitch_lock:
            payload = self.twitch.device_poll(device_code)
            self.twitch.get_user()
            try:
                self.twitch.validate()
            except TwitchError:
                pass
            self._spam_notified = False
            return payload

    def twitch_disconnect(self) -> None:
        with self._twitch_lock:
            self.twitch.disconnect()
            self.oauth = {}
            self._spam_notified = False
            config_mod.clear_oauth()

    def twitch_channel(self) -> dict:
        with self._twitch_lock:
            user_id = self.twitch_user_id()
            if not user_id:
                user = self.twitch.get_user()
                user_id = str(user.get("id") or "")
            return self.twitch.get_channel(user_id)

    def twitch_save_channel(
        self,
        title: str,
        game_id: str,
        language: str | None = None,
        tags: list[str] | None = None,
    ) -> None:
        user_id = self.twitch_user_id()
        if not user_id:
            raise TwitchError("Twitch user is not loaded")
        fields: dict = {"title": title}
        if game_id:
            fields["game_id"] = game_id
        if language:
            fields["broadcaster_language"] = language
        if tags is not None:
            fields["tags"] = tags[:10]
        with self._twitch_lock:
            self.twitch.patch_channel(user_id, fields)

    def twitch_search(self, query: str) -> list[dict]:
        with self._twitch_lock:
            return self.twitch.search_categories(query)

    def twitch_search_games(self, query: str) -> list[dict]:
        with self._twitch_lock:
            return self.twitch.search_games(query)

    def twitch_fetch_key(self) -> str:
        with self._twitch_lock:
            user_id = self.twitch_user_id()
            if not user_id:
                user = self.twitch.get_user()
                user_id = str(user.get("id") or "")
            return self.twitch.get_stream_key(user_id)

    # ---- games (Lutris + Steam + Battle.net) ----------------------------------
    def set_game_detection(self, enabled: bool) -> None:
        games = self.config.setdefault("games", {})
        games["enabled"] = bool(enabled)
        config_mod.save(self.config)
        self.game_watcher.enabled = bool(enabled)
        self.steam_watcher.enabled = bool(enabled)
        self.bnet_watcher.enabled = bool(enabled)
        self._wake.set()

    def set_poe_boost(self, enabled: bool) -> None:
        """Toggle the PoE-only background freeze (other games: wallpaper only)."""
        games = self.config.setdefault("games", {})
        boost = games.setdefault("poe_boost", {})
        boost["enabled"] = bool(enabled)
        config_mod.save(self.config)
        self._wake.set()

    def _pid_alive(self, pid: int) -> bool:
        for watcher in (self.game_watcher, self.steam_watcher, self.bnet_watcher):
            try:
                if watcher.pid_alive(pid):
                    return True
            except (OSError, ValueError):
                continue
        return False

    def _detect_game(self) -> DetectedGame | None:
        """Lutris first, Steam PoE second, Battle.net third; a bad `ps` line never kills polling."""

        try:
            detected = self.game_watcher.detect()
        except Exception:  # noqa: BLE001
            detected = None
        if detected is None:
            try:
                detected = self.steam_watcher.detect()
            except Exception:  # noqa: BLE001
                detected = None
        if detected is None:
            try:
                detected = self.bnet_watcher.detect()
            except Exception:  # noqa: BLE001
                detected = None
        if detected is not None:
            detected = self._drop_stale_ignored(detected)
        return detected

    def _drop_stale_ignored(self, detected: DetectedGame) -> DetectedGame | None:
        """Hide a stuck launcher tree that was already forced to leave.

        Only launcher-only PIDs are ever recorded, and a genuinely new
        launch gets new PIDs, so a real game process (or a fresh launch) is
        never suppressed — only the same dead tree is.
        """
        now = time.monotonic()
        for pid, until in list(self._game_stale_ignore.items()):
            if until <= now:
                del self._game_stale_ignore[pid]
        if detected.pids and all(
            pid in self._game_stale_ignore for pid in detected.pids
        ):
            return None
        return detected

    def _save_game_state(self) -> None:
        self.config["game_active"] = dict(self.game_active) if self.game_active else {}
        self.config["game_restore"] = dict(self.game_restore) if self.game_restore else {}
        config_mod.save(self.config)

    def _poll_game(self, tick: int) -> None:
        games_cfg = self.config.get("games") or {}
        enabled = bool(games_cfg.get("enabled", True))
        if not enabled:
            if (self.game_active or self.game_restore) and not self._game_busy:
                self._game_busy = True
                threading.Thread(target=self._leave_game, daemon=True).start()
            return
        try:
            seconds = float(games_cfg.get("poll_seconds", 5))
        except (TypeError, ValueError):
            seconds = 5.0
        every = max(2, int(round(seconds / 2.0)))
        if tick % every != 0:
            return
        if self._game_busy or time.monotonic() < self._game_retry_at:
            return
        detected = self._detect_game()
        active = self.game_active
        active_pids: list[int] = []
        for value in active.get("pids") or []:
            try:
                active_pids.append(int(value))
            except (TypeError, ValueError):
                continue

        # Keep the game active while any process we matched at launch is
        # alive. Stale launchers are excluded by the detectors, so they
        # cannot hold the game open after the real process tree exits.
        # A launcher-only match that never produces a game process is
        # expired here, so a hung launch cannot pin the title, the boost
        # or the wallpaper pause forever.
        if active and active_pids and any(
            self._pid_alive(pid) for pid in active_pids
        ):
            now = time.monotonic()
            if (
                detected is not None
                and detected.game.slug == active.get("slug")
                and not detected.verified
            ):
                if self._game_unverified_since is None:
                    self._game_unverified_since = now
                elif now - self._game_unverified_since >= STALE_LAUNCHER_AFTER_S:
                    debug(
                        "game: launcher-only for %ds, forcing leave"
                        % int(now - self._game_unverified_since)
                    )
                    for pid in active_pids:
                        self._game_stale_ignore[int(pid)] = now + STALE_LAUNCHER_IGNORE_S
                    self._game_unverified_since = None
                    if not self._game_busy:
                        self._game_busy = True
                        threading.Thread(target=self._leave_game, daemon=True).start()
                    return
            else:
                self._game_unverified_since = None
            if detected is not None and detected.game.slug != active.get("slug"):
                self._game_busy = True
                threading.Thread(target=self._enter_game, args=(detected,), daemon=True).start()
            elif detected is not None and detected.game.slug == active.get("slug"):
                merged = sorted(set(detected.pids)) or active_pids
                if merged != active_pids:
                    active["pids"] = merged
                    self._save_game_state()
                if (
                    detected.verified
                    and self.perf_snapshot is None
                    and is_poe_game(detected.game)
                ):
                    self._engage_poe_boost(detected)
            return
        if (
            active
            and not active_pids
            and detected is not None
            and detected.game.slug == active.get("slug")
        ):
            # Upgrade a pre-PID game_active entry without toggling Twitch.
            active["pids"] = list(detected.pids)
            self._save_game_state()
            return
        if detected is not None:
            self._game_busy = True
            threading.Thread(target=self._enter_game, args=(detected,), daemon=True).start()
        elif active or self.game_restore:
            self._game_busy = True
            threading.Thread(target=self._leave_game, daemon=True).start()

    def _enter_game(self, detected: DetectedGame) -> None:
        try:
            game = detected.game
            if not self.twitch_connected():
                debug("game: Twitch not connected; retry")
                self._game_retry_at = time.monotonic() + 30
                return
            if not self.game_restore:
                channel = self.twitch_channel()
                self.game_restore = {
                    "title": str(channel.get("title") or ""),
                    "game_id": str(channel.get("game_id") or ""),
                    "game_name": str(channel.get("game_name") or ""),
                }
                self._save_game_state()
                debug(
                    "game: snapshot title=%r category=%r"
                    % (self.game_restore.get("title"), self.game_restore.get("game_name"))
                )

            match = pick_twitch_game(self.twitch_search_games(game.name), game.name)
            if match is None:
                match = pick_twitch_game(self.twitch_search(game.name), game.name)
            category_id = str((match or {}).get("id") or "")
            category_name = str((match or {}).get("name") or "")
            title = ("Playing " + format_game_name(game.name))[:140]
            self.twitch_save_channel(
                title, category_id or str(self.game_restore.get("game_id") or "")
            )

            self.game_active = {
                "id": game.id,
                "name": game.name,
                "slug": game.slug,
                "directory": game.directory,
                "category_id": category_id,
                "category_name": category_name,
                "pids": [int(pid) for pid in detected.pids],
                "started": int(time.time()),
            }
            self._game_retry_at = 0.0
            self._game_unverified_since = (
                None if detected.verified else time.monotonic()
            )
            self._save_game_state()
            self._emit("game", {"state": "playing", **self.game_active})
            self._engage_poe_boost(detected)
            if category_id:
                self._notify(
                    "MeyCrucifix game detected",
                    "%s — %s" % (title, category_name),
                    self.status.icon,
                )
            else:
                self._notify(
                    "MeyCrucifix game detected",
                    "%s — no exact Twitch category; left unchanged" % title,
                    self.status.icon,
                )
            debug(
                "game: playing %s (%s) category=%s"
                % (game.name, game.slug, category_name or "-")
            )
        except TwitchError as exc:
            debug("game: enter failed: %s" % exc)
            self._game_retry_at = time.monotonic() + 30
        except Exception as exc:  # noqa: BLE001 - a bad process line must not kill the poll thread
            debug("game: enter crashed: %s" % exc)
            self._game_retry_at = time.monotonic() + 30
        finally:
            self._game_busy = False

    def _poe_boost_cfg(self) -> dict:
        games_cfg = self.config.get("games") or {}
        boost = games_cfg.get("poe_boost") or {}
        if not isinstance(boost, dict):
            return {}
        return boost

    def _engage_poe_boost(self, detected: DetectedGame) -> None:
        """Close the desktop for Path of Exile; other games keep wallpaper-only.

        Launcher-only (unverified) never boosts: a stuck Steam/Lutris launch
        with no game binary must not close the desktop.
        """
        if not is_poe_game(detected.game):
            return
        if not detected.verified:
            return
        if not bool(self._poe_boost_cfg().get("enabled", True)):
            return
        if self.perf_snapshot is not None:
            return  # already boosting (e.g. re-enter with merged PIDs)
        try:
            from .games import process_snapshot

            processes = process_snapshot()
        except Exception:  # noqa: BLE001
            return
        boost = self._poe_boost_cfg()
        try:
            self.perf_snapshot = perf_mod.engage(
                processes,
                game_pids=set(int(pid) for pid in detected.pids),
                kill_list=tuple(boost.get("kill") or perf_mod.DEFAULT_KILL_LIST),
                extra_keep=tuple(boost.get("keep") or ()),
            )
            perf_mod.save_snapshot_file(
                self.perf_snapshot, perf_mod.snapshot_path(config_mod.STATE_DIR)
            )
        except Exception as exc:  # noqa: BLE001 - boost must never break Twitch switching
            debug("game: poe boost failed: %s" % exc)
            self.perf_snapshot = None
            return
        snapshot = self.perf_snapshot
        killed_names = [app.name for app in snapshot.killed]
        debug("game: poe boost engaged killed=%s" % (killed_names,))
        if bool(boost.get("notify", True)):
            self._notify(
                "MeyCrucifix game boost",
                "Path of Exile: closed %s — reopened when you quit"
                % (", ".join(killed_names) or "background apps"),
                self.status.icon,
            )

    def _restore_poe_boost(self) -> None:
        snapshot = self.perf_snapshot
        if snapshot is None:
            return
        self.perf_snapshot = None
        perf_mod.clear_snapshot_file(perf_mod.snapshot_path(config_mod.STATE_DIR))
        try:
            result = perf_mod.restore(snapshot)
        except Exception as exc:  # noqa: BLE001
            debug("game: poe boost restore failed: %s" % exc)
            return
        debug("game: poe boost restored %r" % (result,))
        if bool(self._poe_boost_cfg().get("notify", True)) and result.get("relaunched"):
            self._notify(
                "MeyCrucifix game boost off",
                "Reopened %d" % int(result.get("relaunched") or 0),
                self.status.icon,
            )

    def _leave_game(self) -> None:
        self._game_unverified_since = None
        try:
            # Apps come back first: the RAM/CPU win must not wait on Twitch.
            self._restore_poe_boost()
            if not self.game_restore:
                self.game_active = {}
                self._game_retry_at = 0.0
                self._save_game_state()
                return
            if not self.twitch_connected():
                debug("game: Twitch not connected on restore; retry")
                self._game_retry_at = time.monotonic() + 30
                return
            title = str(self.game_restore.get("title") or "")
            game_id = str(self.game_restore.get("game_id") or "")
            if title:
                self.twitch_save_channel(title, game_id)
            self.game_active = {}
            self.game_restore = {}
            self._game_retry_at = 0.0
            self._save_game_state()
            self._emit("game", {"state": "restored", "title": title, "game_id": game_id})
            self._notify(
                "MeyCrucifix game closed",
                "Restored %s" % (title or "the saved stream details"),
                self.status.icon,
            )
            debug("game: restored title=%r category=%r" % (title, game_id))
        except TwitchError as exc:
            debug("game: restore failed: %s" % exc)
            self._game_retry_at = time.monotonic() + 30
        except Exception as exc:  # noqa: BLE001
            debug("game: restore crashed: %s" % exc)
            self._game_retry_at = time.monotonic() + 30
        finally:
            self._game_busy = False

    # ---- wallpaper --------------------------------------------------
    def wallpaper_snapshot(self) -> dict:
        wall = self.config.get("wallpaper") or {}
        return {
            "enabled": bool(wall.get("enabled", False)),
            "auto_pause": bool(wall.get("auto_pause", True)),
            "running": self.wallpaper.is_running(),
            "paused_for_game": str(self.wallpaper_state.get("paused_for_game") or ""),
            "url": str(wall.get("url") or wallpaper_mod.WALLPAPER_URL),
        }

    def _wallpaper_grace(self) -> float:
        try:
            grace = float((self.config.get("wallpaper") or {}).get("grace_seconds", 11))
        except (TypeError, ValueError):
            grace = 11.0
        return max(0.0, min(111.0, grace))

    def _poll_wallpaper(self) -> None:
        """Keep the Transcend wallpaper in its wanted state.

        Wanted = enabled and not (auto-pause and a game running). A
        game pause drops Hidamari's player (zero GPU, warm server); the
        relaunch after a game waits out the grace period so a launcher
        restart does not flicker the desktop. A manual off quits Hidamari
        entirely. While showing, the window is kept fitted to the work area
        so no page sits under the panels.
        """
        wall = self.config.get("wallpaper") or {}
        enabled = bool(wall.get("enabled", False))
        auto_pause = bool(wall.get("auto_pause", True))
        gaming = bool(self.game_active)
        game_name = str((self.game_active or {}).get("name") or "")
        if not gaming:
            self.wallpaper_state["paused_for_game"] = ""
        # is_running checks the live player, not just the server mode: the
        # server keeps reporting MODE_WEBPAGE after its player is dropped.
        running = self.wallpaper.is_running()
        now = time.monotonic()
        want = enabled and not (auto_pause and gaming)
        if want and not running:
            if now < self._wallpaper_resume_at:
                return
            self._wallpaper_resume_at = 0.0
            ok, message = self.wallpaper.start()
            self.wallpaper_state = {
                "enabled": enabled,
                "running": ok,
                "paused_for_game": "",
            }
            if ok:
                self._emit("wallpaper", self.wallpaper_snapshot())
            else:
                debug("wallpaper: start failed: %s" % message)
                self._wallpaper_resume_at = now + 33.0
        elif not want and running:
            if gaming and auto_pause:
                ok, message = self.wallpaper.pause()
                self.wallpaper_state = {
                    "enabled": enabled,
                    "running": False,
                    "paused_for_game": game_name,
                }
                if ok:
                    debug("wallpaper: paused for %s" % game_name)
                    self._wallpaper_resume_at = now + self._wallpaper_grace()
                else:
                    debug("wallpaper: pause failed: %s" % message)
                    self.wallpaper.stop()
                self._emit("wallpaper", self.wallpaper_snapshot())
            else:
                self.wallpaper.stop()
                self.wallpaper_state = {
                    "enabled": enabled,
                    "running": False,
                    "paused_for_game": "",
                }
                self._emit("wallpaper", self.wallpaper_snapshot())

    def set_wallpaper_enabled(self, enabled: bool) -> None:
        wall = self.config.setdefault("wallpaper", {})
        wall["enabled"] = bool(enabled)
        config_mod.save(self.config)
        self._wallpaper_resume_at = 0.0
        self._wake.set()

    def set_wallpaper_auto_pause(self, auto_pause: bool) -> None:
        wall = self.config.setdefault("wallpaper", {})
        wall["auto_pause"] = bool(auto_pause)
        config_mod.save(self.config)
        self._wallpaper_resume_at = 0.0
        self._wake.set()

    def set_wallpaper_url(self, url: str) -> tuple[bool, str]:
        url = str(url or "").strip()
        if not re.match(r"^https?://", url):
            return False, "The wallpaper URL must start with http:// or https://"
        wall = self.config.setdefault("wallpaper", {})
        wall["url"] = url
        config_mod.save(self.config)
        self.wallpaper.url = url
        if self.wallpaper.is_running():
            self.wallpaper.start(url)
        self._wallpaper_resume_at = 0.0
        self._wake.set()
        return True, "Wallpaper URL saved"

    def set_wallpaper_grace(self, seconds: float) -> None:
        try:
            value = float(seconds)
        except (TypeError, ValueError):
            return
        wall = self.config.setdefault("wallpaper", {})
        wall["grace_seconds"] = max(0.0, min(111.0, value))
        config_mod.save(self.config)

    def set_wallpaper_spacing(self, enabled: bool) -> tuple[bool, str]:
        """Legacy no-op: spacing is inherent now (UA token, every page).

        Strips any leftover ?wallpaper=1 from the stored URL so old configs
        converge on the plain URL. Kept so saved tray state calling it stays
        working.
        """
        from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

        raw = str(
            (self.config.get("wallpaper") or {}).get("url")
            or wallpaper_mod.WALLPAPER_URL
        ).strip() or wallpaper_mod.WALLPAPER_URL
        try:
            parts = urlsplit(raw)
        except ValueError as exc:
            return False, "That wallpaper URL does not parse: %s" % exc
        query = [
            (key, value)
            for key, value in parse_qsl(parts.query, keep_blank_values=True)
            if key != "wallpaper"
        ]
        new_url = urlunsplit(
            (parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment)
        )
        wall = self.config.setdefault("wallpaper", {})
        wall["url"] = new_url
        config_mod.save(self.config)
        self.wallpaper.url = new_url
        if bool(wall.get("enabled", False)):
            return self.restart_wallpaper()
        self._wake.set()
        return True, "Saved — spacing is automatic on every page now"

    def restart_wallpaper(self) -> tuple[bool, str]:
        # start() is idempotent: it returns "already running" on the same
        # URL, so a same-URL restart must go through the force path.
        self._wallpaper_resume_at = 0.0
        ok, message = self.wallpaper.restart()
        self.wallpaper_state = {
            "enabled": bool((self.config.get("wallpaper") or {}).get("enabled", False)),
            "running": ok,
            "paused_for_game": "",
        }
        self._wake.set()
        self._emit("wallpaper", self.wallpaper_snapshot())
        return ok, message

    # ---- feeds --------------------------------------------------------
    def restart_feed(self, which: str) -> tuple[bool, str]:
        service = self.feeds.screen_service if which == "screen" else self.feeds.webcam_service
        ok, message = self.feeds.restart(service)
        self.feed_state = self.feeds.status()
        self._emit("feeds", self.feed_state)
        return ok, message
