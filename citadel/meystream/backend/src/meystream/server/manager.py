"""MeyStream Pi stream manager.

Owns the Twitch-bound handoff on the Pi:
- Serves POST /heartbeat on the LAN. The laptop's heartbeat response carries
  control (go_live on first sighting, ok afterwards).
- Watches MediaMTX path `live` readiness. While the laptop publishes, the
  fallback ffmpeg loop stays stopped (Twitch takes one ingest); when the
  path goes quiet past PRESENCE_TIMEOUT_S, the fallback loop (re)starts.
- Publishes presence {live, source, heartbeat_at} to Supabase `stream_state`
  for the stage. Details (title parts) are owned by rollover/admin, not here.
- Stops children via their own Popen handles on shutdown — never pkill.

Stdlib only. Designed for unit tests with injected fakes (see tests).
"""

from __future__ import annotations

import json
import subprocess
import threading
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from ..protocol import HEARTBEAT_INTERVAL_S, PRESENCE_TIMEOUT_S, GoLive, Heartbeat, parse_wire
from ..title import StreamEntry, format_title
from .mtx import MtxApi
from .supabase import SupaAdmin

TWITCH_RTMP = "rtmp://live.twitch.tv/app/"
FALLBACK_WIDTH, FALLBACK_HEIGHT, FALLBACK_FPS = 1280, 720, 30


@dataclass
class ManagerConfig:
    lan_host: str = "192.168.2.181"
    http_port: int = 8899
    whip_url: str = "http://192.168.2.181:8889/live/whip"
    cam_whip_url: str = "http://192.168.2.181:8889/cam/whip"
    laptop_bearer: str = ""
    twitch_key: str = ""
    tick_s: float = float(HEARTBEAT_INTERVAL_S)


@dataclass
class ManagerState:
    last_heartbeat: dict[str, float] = field(default_factory=dict)
    greeted: set[str] = field(default_factory=set)
    fallback_proc: subprocess.Popen[str] | None = None
    live_since: float | None = None
    last_presence: tuple[bool, str] = (False, "none")


def fallback_cmd(twitch_key: str) -> list[str]:
    """Ultra-light fallback loop (placeholder slate; todo: countdown graphic)."""
    return [
        "ffmpeg", "-hide_banner", "-loglevel", "error",
        "-re", "-f", "lavfi", "-i",
        f"testsrc2=size={FALLBACK_WIDTH}x{FALLBACK_HEIGHT}:rate={FALLBACK_FPS}",
        "-f", "lavfi", "-i", "anullsrc=cl=stereo:r=48000",
        "-c:v", "libx264", "-preset", "veryfast", "-tune", "zerolatency",
        "-c:a", "aac", "-f", "flv", f"{TWITCH_RTMP}{twitch_key}",
    ]


class StreamManager:
    def __init__(
        self,
        config: ManagerConfig,
        mtx: MtxApi,
        supa: SupaAdmin,
        clock: Callable[[], float] = time.time,
        spawn: Callable[[list[str]], subprocess.Popen[str]] = (
            lambda cmd: subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, text=True)
        ),
        current_title: Callable[[], str] = lambda: format_title(
            StreamEntry(topic="Awakening", project="", labor=1, day=1, session=None)
        ),
    ) -> None:
        self.config = config
        self.mtx = mtx
        self.supa = supa
        self.clock = clock
        self.spawn = spawn
        self.current_title = current_title
        self.state = ManagerState()
        self._http: ThreadingHTTPServer | None = None

    # -- heartbeat endpoint -------------------------------------------------
    def handle_heartbeat(self, payload: dict[str, Any]) -> dict[str, Any]:
        msg = parse_wire(payload)
        if not isinstance(msg, Heartbeat):
            raise TypeError(f"unexpected message on /heartbeat: {payload.get('type')!r}")
        now = self.clock()
        self.state.last_heartbeat[msg.client_id] = now
        if msg.client_id not in self.state.greeted:
            self.state.greeted.add(msg.client_id)
            return GoLive(
                whip_url=self.config.whip_url,
                cam_whip_url=self.config.cam_whip_url,
                title=self.current_title(),
                bearer=self.config.laptop_bearer,
            ).wire()
        return {"v": "meystream/1", "type": "ok"}

    def laptop_fresh(self) -> bool:
        last = self.state.last_heartbeat.get("laptop")
        return last is not None and (self.clock() - last) <= PRESENCE_TIMEOUT_S

    # -- tick ------------------------------------------------------------------
    def tick(self) -> None:
        now = self.clock()
        try:
            live_ready = self.mtx.path_ready("live")
        except (OSError, ValueError, KeyError, AssertionError):
            live_ready = self.state.live_since is not None and self.laptop_fresh()

        if live_ready:
            if self.state.live_since is None:
                self.state.live_since = now
            self._stop_fallback()
            live, source = True, "laptop"
        else:
            self.state.live_since = None
            if not self.laptop_fresh():
                self.state.greeted.discard("laptop")
                self._ensure_fallback()
            else:
                # Heartbeat fresh but path quiet (reconnect flap): hold the line —
                # fallback stays down until presence truly times out.
                pass
            live, source = False, "none"

        # Presence is published every tick (not just on change): heartbeat_at
        # freshness is what keeps the stage in live mode.
        self._publish_presence(live, source, now)
        self.state.last_presence = (live, source)

    def _ensure_fallback(self) -> None:
        if not self.config.twitch_key:
            return  # no ingest key configured yet — stay dark, stage shows countdown.
        proc = self.state.fallback_proc
        if proc is not None and proc.poll() is None:
            return
        self.state.fallback_proc = self.spawn(fallback_cmd(self.config.twitch_key))

    def _stop_fallback(self) -> None:
        proc = self.state.fallback_proc
        self.state.fallback_proc = None
        if proc is None or proc.poll() is not None:
            return
        proc.terminate()
        try:
            proc.wait(timeout=11)
        except subprocess.TimeoutExpired:
            proc.kill()

    def _publish_presence(self, live: bool, source: str, now: float) -> None:
        if not self.supa.configured:
            return
        try:
            from datetime import datetime

            self.supa.patch_state({
                "live": live,
                "source": source,
                "heartbeat_at": datetime.fromtimestamp(now, tz=UTC).isoformat(),
            })
        except (OSError, ValueError, KeyError):
            pass  # presence is best-effort; the stage treats staleness as offline.

    # -- serving ------------------------------------------------------------------
    def serve_forever(self) -> None:
        manager = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *args: object) -> None:
                pass

            def do_POST(self) -> None:
                if self.path != "/heartbeat":
                    self.send_response(404)
                    self.end_headers()
                    return
                try:
                    length = int(self.headers.get("Content-Length", "0"))
                    payload = json.loads(self.rfile.read(length).decode() or "{}")
                    body = json.dumps(manager.handle_heartbeat(payload)).encode()
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                except Exception as e:  # noqa: BLE001 — the HTTP boundary must always answer.
                    body = json.dumps({"error": str(e)[:200]}).encode()
                    self.send_response(400)
                    self.send_header("Content-Type", "application/json")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)

            def do_GET(self) -> None:
                if self.path != "/status":
                    self.send_response(404)
                    self.end_headers()
                    return
                live, source = manager.state.last_presence
                body = json.dumps({"live": live, "source": source}).encode()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)

        self._http = ThreadingHTTPServer(("0.0.0.0", self.config.http_port), Handler)
        ticker = threading.Thread(target=self._ticker, daemon=True)
        ticker.start()
        try:
            self._http.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            self.shutdown()

    def _ticker(self) -> None:
        while True:
            time.sleep(self.config.tick_s)
            try:
                self.tick()
            except Exception:  # noqa: BLE001,S110 — the ticker must never die; noise stays out of the logs.
                pass

    def shutdown(self) -> None:
        self._stop_fallback()
        if self._http is not None:
            self._http.shutdown()


def main() -> None:
    import os

    def env(name: str, default: str = "") -> str:
        return os.environ.get(name) or default

    config = ManagerConfig(
        lan_host=env("MEYSTREAM_LAN_HOST", ManagerConfig.lan_host),
        http_port=int(env("MEYSTREAM_HTTP_PORT", str(ManagerConfig.http_port))),
        whip_url=env("MEYSTREAM_WHIP_URL", ManagerConfig.whip_url),
        cam_whip_url=env("MEYSTREAM_CAM_WHIP_URL", ManagerConfig.cam_whip_url),
        laptop_bearer=env("MTX_LAPTOP_PASS"),
        twitch_key=env("MTX_TWITCH_KEY"),
    )
    mtx = MtxApi(api_pass=env("MTX_API_PASS"))
    supa = SupaAdmin(env("SUPABASE_URL"), env("SUPABASE_SERVICE_KEY"))
    StreamManager(config, mtx, supa).serve_forever()


if __name__ == "__main__":
    main()
