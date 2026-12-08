"""Flush the local archive to the shared Supabase. Headless: never import
Kivy, never block game flow. The flush thread is a daemon — it dies with
the app and every unpushed row simply stays queued for the next boot.

Config comes from ~/.config/meychess/sync.env (shipped by pi/deploy.sh):
    SUPABASE_URL              the MeyGateway monolith project URL
    SUPABASE_SERVICE_ROLE_KEY bypasses RLS; the Pi's only write path
    MEYCHESS_USER_ID          auth.users id stamped on every game row
No file (or incomplete file) means sync stays off and the dot hides.
"""

from __future__ import annotations

import json
import os
import threading
import urllib.request
from datetime import datetime, timezone

CONFIG_PATH = os.path.join(
    os.path.expanduser("~"), ".config", "meychess", "sync.env")
BATCH = 99      # moves per REST call
RETRY_S = 55.0  # backoff between flush attempts when nothing nudges


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def load_config(path: str | None = None) -> dict | None:
    """Parse sync.env (KEY=VALUE lines, # comments). None = sync off."""
    p = path or os.environ.get("MEYCHESS_SYNC_ENV") or CONFIG_PATH
    try:
        vals: dict[str, str] = {}
        with open(p) as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                vals[k.strip()] = v.strip().strip("'\"")
        url = vals.get("SUPABASE_URL")
        key = vals.get("SUPABASE_SERVICE_ROLE_KEY")
        user = vals.get("MEYCHESS_USER_ID")
        if not (url and key and user):
            return None
        return {"url": url.rstrip("/"), "key": key, "user_id": user}
    except Exception:
        return None


def _request(method: str, url: str, key: str, payload: list | None = None) -> None:
    """One PostgREST call; any non-2xx or transport error raises."""
    headers = {
        "apikey": key,
        "Authorization": f"Bearer {key}",
        "Prefer": "resolution=merge-duplicates,return=minimal",
    }
    data = None
    if payload is not None:
        data = json.dumps(payload).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=10) as resp:
        if resp.status < 200 or resp.status >= 300:
            raise RuntimeError(f"HTTP {resp.status}")


class SyncEngine:
    """Drains the recorder's queue in the background.

    Push order per flush: trim deletes (takeback-removed plies vanish
    before anything re-lands), games (FK parents), then moves in
    batches. Every push is an upsert, so re-pushing after a failed or
    interrupted flush is always safe. A row is marked synced only after
    its 2xx came back.
    """

    def __init__(self, recorder, config: dict | None = None,
                 batch: int = BATCH, retry_s: float = RETRY_S) -> None:
        self.recorder = recorder
        self.config = config if config is not None else load_config()
        self.batch = batch
        self.retry_s = retry_s
        self.last_ok: str | None = None
        self.last_error: str | None = None
        self._wake = threading.Event()
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None
        recorder.on_change = self.nudge

    @property
    def configured(self) -> bool:
        return self.config is not None

    def state(self) -> str:
        """Dot state: 'off' (no config), 'green' (queue drained),
        'red' (rows queued — the flush will keep trying)."""
        if not self.configured:
            return "off"
        try:
            if self.recorder.pending_count() > 0:
                return "red"
        except Exception:
            return "red"
        return "green"

    def start(self) -> None:
        if not self.configured or self._thread is not None:
            return
        self._thread = threading.Thread(
            target=self._loop, name="meychess-sync", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        self._wake.set()

    def nudge(self) -> None:
        """A new row landed in the queue — flush as soon as possible."""
        self._wake.set()

    def _loop(self) -> None:
        while not self._stop.is_set():
            try:
                if self.flush_once():
                    self.last_ok = _now()
                    self.last_error = None
            except Exception as exc:
                self.last_error = str(exc)
            self._wake.wait(self.retry_s)
            self._wake.clear()

    def flush_once(self) -> bool:
        """Push queued rows; True when the queue drained completely."""
        if not self.configured:
            return True
        cfg = self.config
        base = f"{cfg['url']}/rest/v1"
        key = cfg["key"]
        user_id = cfg["user_id"]

        # 1. trims first: stale server plies must vanish before re-push.
        for game_id, above in self.recorder.pending_trims():
            _request(
                "DELETE",
                f"{base}/meychess_moves?game_id=eq.{game_id}&ply=gt.{above}",
                key)
            self.recorder.mark_trim_synced(game_id)

        # 2. games (FK parents), user_id stamped here — the appliance
        #    has no auth session, so the flush layer owns the column.
        games = self.recorder.pending_games()
        if games:
            _request("POST", f"{base}/meychess_games", key,
                     payload=[{"user_id": user_id, **g} for g in games])
            self.recorder.mark_games_synced([g["id"] for g in games])

        # 3. moves, batched.
        while True:
            moves = self.recorder.pending_moves(self.batch)
            if not moves:
                break
            _request("POST", f"{base}/meychess_moves", key, payload=moves)
            self.recorder.mark_moves_synced(
                [(m["game_id"], m["ply"]) for m in moves])

        return (not self.recorder.pending_trims()
                and not self.recorder.pending_games()
                and not self.recorder.pending_moves(1))
