#!/usr/bin/env python3
"""MeyCrucifix stage server — static bundle + Twitch chat bridge + health.

Runs on the Pi next to the kiosk. One process, Python stdlib only:

  GET /            the built stage (stage/dist, served from this directory)
  GET /events      Server-Sent Events: {type:"chat"} lines and {type:"stats"}
  GET /health      JSON: chat connected, viewers, client count, uptime

The chat thread is an anonymous Twitch IRC reader (the same `justinfan`
approach and spam filter as the old pi-display/twitch_chat.py). Viewer count
is polled from Helix only when ~/.config/meycrucifix/twitch.json exists; with
no credentials the chat header simply omits the stamp.
"""
import base64
import hmac
import json
import mimetypes
import os
import queue
import random
import re
import secrets
import signal
import socket
import ssl
import struct
import subprocess
import sys
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("STAGE_DIST", os.path.join(HERE, "dist"))
HOST = os.environ.get("STAGE_HOST", "127.0.0.1")
PORT = int(os.environ.get("STAGE_PORT", "8900"))
CHANNEL = os.environ.get("TWITCH_CHANNEL", "meygodemperor").lower().lstrip("#")
CHANNEL_LOCK = threading.Lock()
CHANNEL_GEN = 0
IRC_SOCKET: socket.socket | None = None
CONF = os.environ.get("TWITCH_CONF", os.path.expanduser("~/.config/meycrucifix/twitch.json"))
CONF_DIR = os.path.expanduser("~/.config/meycrucifix")
KEY_FILE = os.environ.get("TWITCH_ENV", os.path.join(CONF_DIR, "twitch.env"))
TOKEN_FILE = os.environ.get("CONTROL_TOKEN_FILE", os.path.join(CONF_DIR, "control.token"))
PIN_FILE = os.environ.get("PIN_FILE", os.path.join(CONF_DIR, "pin.txt"))
SUPABASE_ENV_FILE = os.environ.get(
    "SUPABASE_ENV_FILE", os.path.join(CONF_DIR, "supabase.env")
)
DEFAULT_PIN = "Hey Hero, come and chat with me as we’re building $meygateway$"
CACHE_DIR = os.path.expanduser("~/.cache/meycrucifix")
HEALTH_FILE = os.environ.get("HEALTH_FILE", os.path.join(CACHE_DIR, "stream-health.json"))
PUSHER_LOG = os.environ.get("PUSHER_LOG", os.path.join(CACHE_DIR, "stream-pusher.log"))
RECENT = 10
STARTED = time.time()
LEASE_S = 45

# "AI viewers for sale" bots obfuscate by spacing/casing ("Ai vIewers",
# "streamboo . Com"), Unicode math letters, accents and lookalike scripts.
# Flatten compatibility characters first, then match on keyword/domain.
_SPAM_TOKENS = (
    "aiviewer", "viewer", "follower", "streamboo", "twitchstar",
    "buyview", "cheapview", "boostview", "growview", "getview", "primeview",
    "streamboost", "viewerstore", "followerstore",
    # Observed 18 Nov 2026 campaign: "helleo ... vlewers PushFyp . com".
    # The bot misspells "viewers" as "vlewers" and uses math-bold Unicode.
    "helleo", "vlewer", "pushfyp",
)
_DOMAIN_RE = re.compile(
    r"\b[a-z0-9-]{2,}\s*[.]\s*(com|net|org|tv|gg|io|xyz|ru|cc|click|link|site|store|shop)\b",
    re.IGNORECASE,
)

# Common Cyrillic/Greek characters that render like Latin ones. NFKD handles
# the mathematical/fullwidth alphabets; this covers the lookalike scripts it
# leaves alone.
_CONFUSABLES = str.maketrans({
    "а": "a", "в": "b", "е": "e", "і": "i", "ј": "j", "к": "k",
    "м": "m", "н": "h", "о": "o", "р": "p", "с": "c", "т": "t",
    "у": "y", "х": "x",
    "α": "a", "β": "b", "ε": "e", "ι": "i", "κ": "k", "ν": "v",
    "ο": "o", "ρ": "p", "τ": "t", "υ": "u", "χ": "x",
})


def log(msg: str) -> None:
    print("%s %s" % (time.strftime("%H:%M:%S"), msg), flush=True)


def read_pin() -> str:
    try:
        with open(PIN_FILE, encoding="utf-8") as handle:
            text = handle.read().strip()
        if text:
            return text
    except OSError:
        pass
    return DEFAULT_PIN


PIN_TEXT = read_pin()


def write_pin(text: str) -> bool:
    """Persist the stage's pinned chat line. Returns False when unusable."""
    global PIN_TEXT
    text = text.strip()
    if not text or len(text) > 500:
        return False
    try:
        os.makedirs(CONF_DIR, exist_ok=True)
        tmp = PIN_FILE + ".tmp"
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            handle.write(text + "\n")
        os.replace(tmp, PIN_FILE)
    except OSError as exc:
        log("pin: write failed: %s" % exc)
        return False
    PIN_TEXT = text
    return True


def _read_supabase_env_file() -> dict:
    values: dict = {}
    try:
        with open(SUPABASE_ENV_FILE, encoding="utf-8") as handle:
            for line in handle.read().splitlines():
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, _, value = line.partition("=")
                values[key.strip()] = value.strip().strip('"').strip("'")
    except OSError:
        pass
    return values


def supabase_transcend_config() -> tuple[str, str, str]:
    """Supabase URL, service_role key and Transcend user id for the Pi proxy.

    Env vars win; `~/.config/meycrucifix/supabase.env` (0600) is the file
    fallback. Empty strings mean unconfigured — the stage then shows all ink.
    """
    file_values = _read_supabase_env_file()
    url = os.environ.get("SUPABASE_URL", "") or file_values.get("SUPABASE_URL", "")
    key = os.environ.get("SUPABASE_SERVICE_KEY", "") or file_values.get(
        "SUPABASE_SERVICE_KEY", ""
    )
    user_id = os.environ.get("TRANSCEND_USER_ID", "") or file_values.get(
        "TRANSCEND_USER_ID", ""
    )
    return url.rstrip("/"), key, user_id


_TRANSCEND_CACHE: dict = {"ts": 0.0, "day": "", "done": [], "auto": []}
_TRANSCEND_TTL_S = 60


def transcend_day(now: float | None = None) -> str:
    """Device-local board day — `YYYY-MM-DD`, the board's day shape everywhere.

    Days start at 3am, so the small hours still belong to yesterday. Mirrors
    the app's `meyToday()`; the Pi proxy must not flip at midnight.
    """
    ts = time.time() if now is None else now
    lt = time.localtime(ts)
    if lt.tm_hour < 3:
        lt = time.localtime(ts - 86400)
    return time.strftime("%Y-%m-%d", lt)


_TRANSCEND_CACHE_FILE = os.environ.get(
    "TRANSCEND_CACHE_FILE", os.path.join(CACHE_DIR, "transcend-cache.json")
)


def _load_transcend_cache() -> None:
    """Seed from the last good fetch (same board day only) so a reboot or an
    uplink outage mid-day shows last known marks, not all-ink."""
    try:
        with open(_TRANSCEND_CACHE_FILE, encoding="utf-8") as handle:
            saved = json.load(handle)
        if saved.get("day") == transcend_day() and isinstance(saved.get("done"), list):
            done = [d for d in saved["done"] if isinstance(d, str)]
            auto = saved.get("auto")
            if not isinstance(auto, list):
                # Pre-generalisation cache shape: abyss_auto bool.
                auto = ["abyss"] if saved.get("abyss_auto") and "abyss" in done else []
            _TRANSCEND_CACHE.update(
                {
                    "ts": 0.0,
                    "day": saved["day"],
                    "done": done,
                    "auto": [d for d in auto if isinstance(d, str)],
                }
            )
    except (OSError, ValueError):
        pass


def _save_transcend_cache(day: str, done: list, auto: list | None = None) -> None:
    try:
        os.makedirs(CACHE_DIR, exist_ok=True)
        tmp = _TRANSCEND_CACHE_FILE + ".tmp"
        with open(tmp, "w", encoding="utf-8") as handle:
            json.dump({"day": day, "done": done, "auto": list(auto or [])}, handle)
        os.replace(tmp, _TRANSCEND_CACHE_FILE)
    except OSError:
        pass


_load_transcend_cache()


def fetch_transcend_today(force: bool = False) -> dict:
    """Today's done elements from Supabase, cached for 60 s.

    Returns {"day": "YYYY-MM-DD", "done": [...], "auto": [...]} —
    `auto` mirrors the app: any task completed by itself wears black tag
    ink where a manual completion's is white. Any failure (no creds,
    network, bad response) returns the last good value, or empty — the stage
    treats that as all ink and keeps running.
    """
    now = time.time()
    day = transcend_day(now)
    if (
        not force
        and _TRANSCEND_CACHE.get("day") == day
        and now - float(_TRANSCEND_CACHE.get("ts", 0)) < _TRANSCEND_TTL_S
    ):
        return {"day": day, "done": list(_TRANSCEND_CACHE.get("done", [])), "auto": list(_TRANSCEND_CACHE.get("auto", []))}

    url, key, user_id = supabase_transcend_config()
    if not url or not key or not user_id:
        return {"day": day, "done": list(_TRANSCEND_CACHE.get("done", [])), "auto": list(_TRANSCEND_CACHE.get("auto", []))}

    try:
        query = urllib.parse.urlencode(
            {
                "user_id": "eq." + user_id,
                "day": "eq." + day,
                "select": "element,status,auto",
            }
        )
        request = urllib.request.Request(
            "%s/rest/v1/meyavatar_transcend?%s" % (url, query),
            headers={
                "apikey": key,
                "Authorization": "Bearer " + key,
                "Accept": "application/json",
            },
            method="GET",
        )
        with urllib.request.urlopen(request, timeout=8) as response:
            payload = json.loads(response.read() or b"[]")
        rows = payload if isinstance(payload, list) else []
        done = sorted(
            {
                str(row.get("element") or "")
                for row in rows
                if isinstance(row, dict) and row.get("status") == "done" and row.get("element")
            }
        )
        auto = sorted(
            {
                str(row.get("element") or "")
                for row in rows
                if isinstance(row, dict) and row.get("status") == "done" and row.get("auto") and row.get("element")
            }
        )
        _TRANSCEND_CACHE.update({"ts": now, "day": day, "done": done, "auto": auto})
        _save_transcend_cache(day, done, auto)
        return {"day": day, "done": done, "auto": auto}
    except Exception as exc:  # noqa: BLE001 - the stage must never break on this
        log("transcend: %s" % exc)
        return {"day": day, "done": list(_TRANSCEND_CACHE.get("done", [])), "auto": list(_TRANSCEND_CACHE.get("auto", []))}


# ---------------------------------------------------------------------------
# Transcend realtime — Supabase postgres_changes over a stdlib websocket
# (Phoenix v1). One channel on the board table, filtered to our user; the
# access token is the service_role key, so RLS never gates us. Every change
# refreshes the cache (busting the 60 s REST poll) and pushes a stats frame
# so the stage updates within seconds. The REST poll stays as the self-heal
# floor: a dead socket degrades to 60 s staleness, never a stuck board.
# ---------------------------------------------------------------------------

_WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


def _ws_send(sock: socket.socket, payload: str) -> None:
    raw = payload.encode()
    frame = bytearray([0x81])
    mask = os.urandom(4)
    length = len(raw)
    if length < 126:
        frame += bytes([(length | 0x80)])
    elif length < 65536:
        frame += bytes([(126 | 0x80)]) + struct.pack("!H", length)
    else:
        frame += bytes([(127 | 0x80)]) + struct.pack("!Q", length)
    frame += mask
    frame += bytes(b ^ mask[i % 4] for i, b in enumerate(raw))
    sock.sendall(bytes(frame))


def _recv_exact(sock: socket.socket, count: int) -> bytes:
    chunks = []
    while sum(len(part) for part in chunks) < count:
        piece = sock.recv(count - sum(len(part) for part in chunks))
        if not piece:
            raise ConnectionError("websocket closed")
        chunks.append(piece)
    return b"".join(chunks)


def _ws_recv(sock: socket.socket) -> tuple[int, bytes]:
    """Read one message, reassembling fragments; answers pings inline."""
    opcode = 0
    payload = b""
    first = True
    while True:
        head = _recv_exact(sock, 2)
        fin = bool(head[0] & 0x80)
        op = head[0] & 0x0F
        masked = bool(head[1] & 0x80)
        length = head[1] & 0x7F
        if length == 126:
            length = struct.unpack("!H", _recv_exact(sock, 2))[0]
        elif length == 127:
            length = struct.unpack("!Q", _recv_exact(sock, 8))[0]
        if masked:
            mask = _recv_exact(sock, 4)
        body = _recv_exact(sock, length) if length else b""
        if masked:
            body = bytes(b ^ mask[i % 4] for i, b in enumerate(body))
        if op == 0x8:
            raise ConnectionError("websocket closed by peer")
        if op == 0x9:
            pong = bytearray([0x8A, len(body) if length < 126 else 126])
            if length >= 126:
                pong += struct.pack("!H", length)
            sock.sendall(bytes(pong) + body)
            continue
        if op == 0xA:
            continue
        if first:
            opcode = op
            first = False
        payload += body
        if fin:
            return opcode, payload


def _realtime_once() -> None:
    url, key, user_id = supabase_transcend_config()
    if not url or not key or not user_id:
        raise ValueError("transcend realtime not configured")
    host = urllib.parse.urlparse(url).hostname or ""
    if not host:
        raise ValueError("bad Supabase URL")

    raw = socket.create_connection((host, 443), timeout=10)
    sock = ssl.create_default_context().wrap_socket(raw, server_hostname=host)
    try:
        handshake = (
            "GET /realtime/v1/websocket?apikey=%s&vsn=1.0.0 HTTP/1.1\r\n"
            "Host: %s\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            "Sec-WebSocket-Key: %s\r\n"
            "Sec-WebSocket-Version: 13\r\n\r\n"
        ) % (key, host, base64.b64encode(os.urandom(16)).decode())
        sock.sendall(handshake.encode())
        response = b""
        while b"\r\n\r\n" not in response:
            chunk = sock.recv(4096)
            if not chunk:
                raise ConnectionError("websocket handshake failed")
            response += chunk
            if len(response) > 16384:
                raise ConnectionError("websocket handshake too large")
        if b" 101 " not in response.split(b"\r\n", 1)[0]:
            raise ConnectionError("websocket handshake rejected")

        ref = [0]

        def send(event: str, topic: str, payload: dict) -> None:
            ref[0] += 1
            _ws_send(
                sock,
                json.dumps(
                    {"topic": topic, "event": event, "payload": payload, "ref": str(ref[0])}
                ),
            )

        channel = "realtime:meyavatar_transcend"
        send(
            "phx_join",
            channel,
            {
                "config": {
                    "broadcast": {"ack": False},
                    "postgres_changes": [
                        {
                            "event": "*",
                            "schema": "public",
                            "table": "meyavatar_transcend",
                            "filter": "user_id=eq." + user_id,
                        }
                    ],
                },
                "access_token": key,
            },
        )

        joined = False
        last_rx = time.monotonic()
        last_beat = 0.0
        sock.settimeout(35)
        while True:
            now = time.monotonic()
            if now - last_beat > 25:
                send("heartbeat", "phoenix", {})
                last_beat = now
            if now - last_rx > 75:
                raise ConnectionError("realtime silent for 75 s")
            try:
                opcode, body = _ws_recv(sock)
            except socket.timeout:
                continue
            if opcode != 0x1:
                continue
            last_rx = time.monotonic()
            try:
                msg = json.loads(body)
            except ValueError:
                continue
            event = msg.get("event")
            if event == "phx_reply":
                status = (msg.get("payload") or {}).get("status")
                if status == "error":
                    raise ConnectionError("realtime join rejected: %s" % body[:160])
                if not joined:
                    joined = True
                    log("realtime: joined transcend channel")
                continue
            if event == "phx_error" or event == "phx_close":
                raise ConnectionError("realtime channel %s" % event)
            if event != "postgres_changes" or not joined:
                continue
            try:
                record = ((msg.get("payload") or {}).get("data") or {}).get("record") or {}
            except AttributeError:
                record = {}
            if record.get("day") and record.get("day") != transcend_day():
                continue
            before = list(_TRANSCEND_CACHE.get("done", []))
            current = fetch_transcend_today(force=True)
            if current.get("done") != before:
                log("realtime: board -> %s" % ",".join(current.get("done", [])))
            HUB.broadcast_stats()
    finally:
        try:
            sock.close()
        except OSError:
            pass


def realtime_loop() -> None:
    """The Pi-side half of Transcend realtime. Reconnects with backoff; a
    dead socket degrades to the 60 s REST poll, never a stuck board."""
    backoff = 2
    while True:
        try:
            _realtime_once()
            backoff = 2
        except Exception as exc:  # noqa: BLE001 - the loop is the error handler
            log("realtime: %s (retry in %ss)" % (exc, backoff))
        time.sleep(backoff)
        backoff = min(backoff * 2, 30)


def _flatten(text: str) -> str:
    """Fold compatibility alphabets, accents, format chars and lookalikes."""
    flat = unicodedata.normalize("NFKD", text)
    flat = "".join(
        ch for ch in flat
        if not unicodedata.combining(ch) and unicodedata.category(ch) != "Cf"
    )
    return flat.lower().translate(_CONFUSABLES)


def is_spam(text: str) -> bool:
    flat = _flatten(text)
    norm = re.sub(r"[^a-z0-9]", "", flat)
    if any(tok in norm for tok in _SPAM_TOKENS):
        return True
    return bool(_DOMAIN_RE.search(flat))


def parse_privmsg(text: str) -> tuple[str, str, str, str] | None:
    """Return (nick, body, message_id, room_id) from a PRIVMSG line.

    Twitch sends IRCv3 tags once `twitch.tv/tags` is requested:
      @...;id=abc-123;room-id=1609983592;... :nick!nick@... PRIVMSG #chan :hello
    The message id is what Helix needs to delete a spam line.
    """
    tags: dict[str, str] = {}
    line = text
    if line.startswith("@"):
        raw, sep, line = line[1:].partition(" ")
        if not sep:
            return None
        for part in raw.split(";"):
            key, _, value = part.partition("=")
            if key:
                tags[key] = value
    if " PRIVMSG " not in line:
        return None
    prefix, rest = line.split(" PRIVMSG ", 1)
    nick = prefix[1:].split("!", 1)[0] if prefix.startswith(":") else prefix.split("!", 1)[0]
    body = rest.split(" :", 1)[1] if " :" in rest else ""
    if not body:
        return None
    return nick, body, tags.get("id", ""), tags.get("room-id", "")


def write_env_value(name: str, value: str) -> None:
    """Atomically set one NAME=value in twitch.env, preserving the rest."""
    os.makedirs(os.path.dirname(KEY_FILE), exist_ok=True)
    lines: list[str] = []
    try:
        with open(KEY_FILE) as handle:
            lines = handle.read().splitlines()
    except OSError:
        pass
    out: list[str] = []
    replaced = False
    for line in lines:
        if line.startswith(name + "="):
            if not replaced:
                out.append("%s=%s" % (name, value))
                replaced = True
        else:
            out.append(line)
    if not replaced:
        out.append("%s=%s" % (name, value))
    tmp = KEY_FILE + ".tmp"
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as handle:
        handle.write("\n".join(out) + "\n")
    os.replace(tmp, KEY_FILE)


class Hub:
    """Fan-out for chat lines and stats, with a short backlog for reconnects."""

    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.clients: list[queue.Queue] = []
        self.recent: list[dict] = []
        self.viewers: str | None = None
        self.live = False
        # None = pusher disabled/unknown, True = pushing, False = enabled but not ok.
        self.pusher: bool | None = None
        # The operator's intent: true the moment the tray asks for a broadcast,
        # even before the pusher has a health file. This is what lets the stage
        # say CONNECTING instead of OFFLINE while it is coming up.
        self.pushing = False
        self.push_note = ""
        self.chat_ok = False

    def publish(self, nick: str, text: str) -> None:
        msg = {
            "type": "chat",
            "id": "%.3f" % time.time(),
            "nick": nick,
            "text": text,
            "time": time.strftime("%H:%M"),
        }
        with self.lock:
            self.recent = (self.recent + [msg])[-RECENT:]
            for client in self.clients:
                client.put(msg)

    def report_spam(self, nick: str, text: str, message_id: str, room_id: str) -> None:
        """Send a spam event only to live clients; never into `recent`.

        The stage ignores unknown SSE types, so the line stays out of the
        visible chat. The tray consumes it and deletes the Twitch message.
        """
        if not message_id:
            return
        msg = {
            "type": "spam",
            "id": message_id,
            "nick": nick,
            "text": text,
            "room_id": room_id,
            "time": time.strftime("%H:%M"),
        }
        with self.lock:
            for client in self.clients:
                client.put(msg)

    def stats_payload(self) -> dict:
        # Fetch through the TTL cache instead of reading it raw: the cache
        # only fills on a /transcend-today poll or a realtime event, so a
        # raw read could broadcast a stale (or boot-time empty) board
        # forever when neither fires — the stage then trusts the SSE set
        # over its own poll and the board freezes. TTL keeps this ≤1/min.
        today = fetch_transcend_today()
        return {
            "type": "stats",
            "live": self.live,
            "pin": PIN_TEXT,
            "done": list(today.get("done", [])),
            "auto": list(today.get("auto", [])),
            # "Enabled but not ok" is a failure; disabled/unknown is not.
            "failing": self.pusher is False,
            "pushing": self.pushing,
            "note": self.push_note,
            "viewers": self.viewers,
        }

    def broadcast_stats(self) -> None:
        with self.lock:
            for client in self.clients:
                client.put(self.stats_payload())

    def subscribe(self) -> queue.Queue:
        client: queue.Queue = queue.Queue()
        with self.lock:
            self.clients.append(client)
            backlog = list(self.recent)
            stats = self.stats_payload()
        for msg in backlog:
            client.put(msg)
        client.put(stats)
        return client

    def unsubscribe(self, client: queue.Queue) -> None:
        with self.lock:
            if client in self.clients:
                self.clients.remove(client)


HUB = Hub()


def set_channel(name: str) -> tuple[bool, str]:
    global CHANNEL, CHANNEL_GEN
    name = name.strip().lower().lstrip("#")
    if not re.fullmatch(r"[a-z0-9_]{3,25}", name):
        return False, "invalid-channel"
    with CHANNEL_LOCK:
        CHANNEL = name
        CHANNEL_GEN += 1
        sock = IRC_SOCKET
    if sock is not None:
        try:
            sock.close()
        except OSError:
            pass
    write_env_value("TWITCH_CHANNEL", name)
    log("channel: -> #%s" % name)
    HUB.broadcast_stats()
    return True, ""


def irc_loop() -> None:
    global IRC_SOCKET
    nick = "justinfan%d" % random.randint(10000, 99999)
    while True:
        with CHANNEL_LOCK:
            channel = CHANNEL
            generation = CHANNEL_GEN
        sock = None
        try:
            # 300 s, and send our own PING on a timeout. The old 90 s recv
            # timeout tore down a perfectly healthy quiet chat every 90 s.
            sock = socket.create_connection(("irc.chat.twitch.tv", 6667), timeout=300)
            sock.settimeout(300)
            IRC_SOCKET = sock
            sock.sendall(b"PASS SCHMOOPIIE\r\n")
            sock.sendall(("NICK %s\r\n" % nick).encode())
            sock.sendall(b"CAP REQ :twitch.tv/tags\r\n")
            sock.sendall(("JOIN #%s\r\n" % channel).encode())
            HUB.chat_ok = True
            log("irc: joined #%s as %s" % (channel, nick))

            buf = b""
            while True:
                if generation != CHANNEL_GEN:
                    raise ConnectionError("channel changed")
                try:
                    data = sock.recv(4096)
                except socket.timeout:
                    sock.sendall(b"PING :tmi.twitch.tv\r\n")
                    continue
                if not data:
                    raise ConnectionError("irc closed")
                buf += data
                while b"\r\n" in buf:
                    line, buf = buf.split(b"\r\n", 1)
                    text = line.decode("utf-8", "replace")
                    if text.startswith("PING"):
                        sock.sendall(b"PONG :tmi.twitch.tv\r\n")
                    else:
                        parsed = parse_privmsg(text)
                        if parsed is not None:
                            speaker, body, message_id, room_id = parsed
                            if is_spam(body):
                                HUB.report_spam(speaker, body, message_id, room_id)
                            else:
                                HUB.publish(speaker, body)
        except Exception as exc:  # noqa: BLE001 - the loop is the error handler
            HUB.chat_ok = False
            log("irc: %s" % exc)
        finally:
            IRC_SOCKET = None
            if sock is not None:
                try:
                    sock.close()
                except OSError:
                    pass
        time.sleep(5)


def _app_token(cid: str, secret: str) -> str:
    body = urllib.parse.urlencode(
        {"client_id": cid, "client_secret": secret, "grant_type": "client_credentials"}
    ).encode()
    request = urllib.request.Request(
        "https://id.twitch.tv/oauth2/token", data=body, method="POST"
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        return json.load(response)["access_token"]


def stats_loop() -> None:
    try:
        with open(CONF) as handle:
            conf = json.load(handle)
        cid, secret = conf["client_id"], conf["client_secret"]
    except Exception as exc:  # noqa: BLE001
        log("stats: no credentials (%s) — channel state stays offline" % exc)
        return

    token = None
    while True:
        url = "https://api.twitch.tv/helix/streams?user_login=%s" % CHANNEL
        try:
            if token is None:
                token = _app_token(cid, secret)
            request = urllib.request.Request(
                url, headers={"Authorization": "Bearer " + token, "Client-Id": cid}
            )
            try:
                with urllib.request.urlopen(request, timeout=20) as response:
                    payload = json.load(response)
            except urllib.error.HTTPError as err:
                if err.code == 401:
                    token = _app_token(cid, secret)
                    continue
                raise
            if payload.get("data"):
                HUB.live = True
                HUB.viewers = "{:,}".format(payload["data"][0]["viewer_count"])
            else:
                HUB.live = False
                HUB.viewers = "0"
            HUB.broadcast_stats()
        except Exception as exc:  # noqa: BLE001
            log("stats: %s" % exc)
        time.sleep(10)


HEALTH_STALE_S = 30


def pusher_loop() -> None:
    """The local pusher's health drives the FAILING state.

    `enabled && !ok` means we are supposed to be live but the push is broken
    (bad key, Twitch down, network). A stale file means the pusher is not
    running at all, which is not a failure — it is simply off.
    """
    while True:
        state: bool | None = None
        note = ""
        try:
            with open(HEALTH_FILE) as handle:
                health = json.load(handle)
            fresh = time.time() - float(health.get("ts", 0)) < HEALTH_STALE_S
            note = str(health.get("note") or "")
            if fresh and health.get("enabled"):
                state = bool(health.get("ok"))
        except Exception:  # noqa: BLE001
            state = None
        if state != HUB.pusher or note != HUB.push_note:
            HUB.pusher = state
            HUB.push_note = note
            HUB.broadcast_stats()
        time.sleep(2)


def ensure_token() -> str:
    """Create the control token on first boot; the tray reads it once."""
    os.makedirs(os.path.dirname(TOKEN_FILE), exist_ok=True)
    if not os.path.exists(TOKEN_FILE):
        try:
            fd = os.open(TOKEN_FILE, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        except FileExistsError:
            pass
        else:
            with os.fdopen(fd, "w") as handle:
                handle.write(secrets.token_hex(32) + "\n")
            log("control: token created at %s" % TOKEN_FILE)
    try:
        return open(TOKEN_FILE).read().strip()
    except OSError:
        return ""


class Pusher:
    """Owns the Twitch pusher process so the tray can start/stop it at runtime.

    The old runtime started `stream_pusher.py` inside `run-stage.sh` and gated
    it with `STAGE_NO_PUSH`, so going live meant rewriting the boot script and
    restarting the whole stage. Here the server is the supervisor: it spawns
    the pusher on demand, watches it, and tears down the process group on stop.
    The desired state is in memory only — a reboot comes back offline, and the
    tray re-arms if it was live.
    """

    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.proc: subprocess.Popen | None = None
        self.desired = False
        self.lease = False
        self.last_seen = 0.0
        self.error = ""
        self.started_at = 0.0
        self._last_attempt = 0.0
        self._backoff = 0
        self._stop = threading.Event()
        self.thread = threading.Thread(target=self._loop, name="pusher-super", daemon=True)

    # ---- key handling -------------------------------------------------
    def load_key(self) -> str:
        try:
            with open(KEY_FILE) as handle:
                for line in handle:
                    line = line.strip()
                    if line.startswith("TWITCH_KEY="):
                        return line.split("=", 1)[1].strip().strip("'\"")
        except OSError:
            pass
        return os.environ.get("TWITCH_KEY", "").strip()

    def key_set(self) -> bool:
        return bool(self.load_key())

    def key_tail(self) -> str:
        key = self.load_key()
        return key[-4:] if key else ""

    def write_key(self, key: str) -> bool:
        key = key.strip()
        if not key or len(key) > 200 or any(c in key for c in "\r\n\0"):
            return False
        os.makedirs(os.path.dirname(KEY_FILE), exist_ok=True)
        lines: list[str] = []
        try:
            with open(KEY_FILE) as handle:
                lines = handle.read().splitlines()
        except OSError:
            pass
        out: list[str] = []
        replaced = False
        for line in lines:
            if line.startswith("TWITCH_KEY="):
                if not replaced:
                    out.append("TWITCH_KEY=%s" % key)
                    replaced = True
            else:
                out.append(line)
        if not replaced:
            out.append("TWITCH_KEY=%s" % key)
        tmp = KEY_FILE + ".tmp"
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w") as handle:
            handle.write("\n".join(out) + "\n")
        os.replace(tmp, KEY_FILE)
        self.error = ""
        return True

    # ---- health -------------------------------------------------------
    def write_health(self, ok: bool, enabled: bool, note: str = "") -> None:
        try:
            os.makedirs(os.path.dirname(HEALTH_FILE), exist_ok=True)
            tmp = HEALTH_FILE + ".tmp"
            with open(tmp, "w") as handle:
                json.dump({"ok": ok, "enabled": enabled, "ts": time.time(),
                           "reconnects": 0, "note": note}, handle)
            os.replace(tmp, HEALTH_FILE)
        except OSError:
            pass

    # ---- process ------------------------------------------------------
    def _spawn(self) -> bool:
        key = self.load_key()
        if not key:
            self.error = "no-key"
            return False
        os.makedirs(os.path.dirname(PUSHER_LOG), exist_ok=True)
        env = dict(os.environ)
        env["TWITCH_KEY"] = key
        env["STREAM_URL"] = os.environ.get("STREAM_URL", "rtsp://127.0.0.1:8556/streamout")
        try:
            logf = open(PUSHER_LOG, "ab", buffering=0)
        except OSError:
            logf = None
        try:
            self.proc = subprocess.Popen(
                [sys.executable, os.path.join(HERE, "stream_pusher.py")],
                cwd=HERE,
                env=env,
                stdin=subprocess.DEVNULL,
                stdout=logf or subprocess.DEVNULL,
                stderr=logf or subprocess.DEVNULL,
                start_new_session=True,
            )
        except Exception as exc:  # noqa: BLE001
            self.error = str(exc)
            self.proc = None
            return False
        finally:
            if logf is not None:
                logf.close()
        self.started_at = time.time()
        self.error = ""
        return True

    def _kill(self) -> None:
        proc = self.proc
        self.proc = None
        if proc is None or proc.poll() is not None:
            return
        try:
            os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
        except Exception:  # noqa: BLE001
            try:
                proc.terminate()
            except Exception:  # noqa: BLE001
                pass
        try:
            proc.wait(timeout=5)
        except Exception:  # noqa: BLE001
            try:
                os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
            except Exception:  # noqa: BLE001
                pass

    # ---- supervisor ---------------------------------------------------
    def _loop(self) -> None:
        while not self._stop.wait(2):
            with self.lock:
                desired = self.desired
                lease = self.lease
                last_seen = self.last_seen
                proc = self.proc
            if desired and lease and last_seen and time.time() - last_seen > LEASE_S:
                log("push: control lost for %ds, stopping" % LEASE_S)
                self.stop("control-lost")
                continue
            if desired:
                if proc is None or proc.poll() is not None:
                    if self._backoff and time.time() - self._last_attempt < self._backoff:
                        continue
                    self._last_attempt = time.time()
                    if self._spawn():
                        self._backoff = 0
                        log("push: pusher started")
                    else:
                        self._backoff = min((self._backoff or 2) * 2, 30)
                        log("push: start failed (%s)" % self.error)
            elif proc is not None:
                self._kill()
                self.write_health(False, False, "stopped")
                log("push: pusher stopped")

    # ---- api ----------------------------------------------------------
    def _set(self, on: bool, lease: bool = False) -> None:
        with self.lock:
            self.desired = on
            self.lease = bool(lease) if on else False
            self.last_seen = time.time()
        HUB.pushing = on
        if on:
            HUB.push_note = ""
        else:
            HUB.push_note = "stopped"
            HUB.pusher = None
        HUB.broadcast_stats()

    def start(self, lease: bool = True) -> tuple[bool, str]:
        if not self.load_key():
            self.error = "no-key"
            return False, "no-key"
        self._set(True, lease)
        return True, ""

    def stop(self, note: str = "stopped") -> None:
        self._set(False)
        self._kill()
        self.write_health(False, False, note)

    def restart(self) -> None:
        self._kill()
        with self.lock:
            self._backoff = 0
            self._last_attempt = 0.0
        if self.desired:
            HUB.push_note = ""
            HUB.broadcast_stats()

    def touch(self) -> None:
        with self.lock:
            self.last_seen = time.time()

    def state(self) -> dict:
        with self.lock:
            running = self.proc is not None and self.proc.poll() is None
            return {
                "desired": self.desired,
                "running": running,
                "lease": self.lease,
                "key_set": self.key_set(),
                "key_tail": self.key_tail(),
                "note": self.error,
                "started_at": self.started_at,
            }

    def shutdown(self) -> None:
        self._stop.set()
        self._kill()


PUSHER = Pusher()


class Handler(BaseHTTPRequestHandler):
    server_version = "MeyCrucifixStage/1.0"
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt: str, *args) -> None:  # noqa: A003
        pass

    def _json(self, payload: dict, status: int = 200) -> None:
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _events(self) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "keep-alive")
        self.send_header("X-Accel-Buffering", "no")
        self.end_headers()

        client = HUB.subscribe()
        try:
            self.wfile.write(b"retry: 2000\n\n")
            self.wfile.flush()
            while True:
                try:
                    msg = client.get(timeout=15)
                except queue.Empty:
                    self.wfile.write(b": ping\n\n")
                    self.wfile.flush()
                    continue
                self.wfile.write(("data: " + json.dumps(msg) + "\n\n").encode())
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            pass
        finally:
            HUB.unsubscribe(client)

    def _static(self, path: str) -> None:
        rel = path.lstrip("/") or "index.html"
        target = os.path.normpath(os.path.join(ROOT, rel))
        if not target.startswith(ROOT) or not os.path.isfile(target):
            self._json({"error": "not found"}, 404)
            return

        content_type, _ = mimetypes.guess_type(target)
        if content_type is None:
            content_type = "application/octet-stream"
        with open(target, "rb") as handle:
            body = handle.read()

        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        if "/assets/" in path:
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        else:
            self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:  # noqa: N802
        path = urllib.parse.urlparse(self.path).path
        if path == "/health":
            self._json(
                {
                    "ok": True,
                    "uptime": int(time.time() - STARTED),
                    "chat": HUB.chat_ok,
                    "live": HUB.live,
                    "pushing": HUB.pushing,
                    "failing": HUB.pusher is False,
                    "push_note": HUB.push_note,
                    "key_set": PUSHER.key_set(),
                    "viewers": HUB.viewers,
                    "clients": len(HUB.clients),
                    "channel": CHANNEL,
                    "pin": PIN_TEXT,
                }
            )
        elif path == "/control/state":
            if not self._authorized():
                time.sleep(0.2)
                self._json({"error": "unauthorized"}, 401)
                return
            self._control_state()
        elif path == "/transcend-today":
            payload = fetch_transcend_today()
            payload["ok"] = True
            self._json(payload)
        elif path == "/events":
            self._events()
        else:
            self._static(path)

    # ---- control plane ------------------------------------------------
    def _authorized(self) -> bool:
        token = ensure_token()
        header = self.headers.get("Authorization", "")
        if not token or not header.startswith("Bearer "):
            return False
        return hmac.compare_digest(header[7:].strip(), token)

    def _body(self) -> dict | None:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return None
        if length <= 0 or length > 16384:
            return None
        try:
            payload = json.loads(self.rfile.read(length) or b"{}")
        except Exception:  # noqa: BLE001
            return None
        return payload if isinstance(payload, dict) else None

    def _control_state(self) -> None:
        PUSHER.touch()
        state = PUSHER.state()
        state.update(
            {
                "ok": True,
                "live": HUB.live,
                "viewers": HUB.viewers,
                "chat": HUB.chat_ok,
                "pusher_ok": HUB.pusher,
                "push_note": HUB.push_note,
                "channel": CHANNEL,
                "pin": PIN_TEXT,
                "uptime": int(time.time() - STARTED),
            }
        )
        self._json(state)

    def do_POST(self) -> None:  # noqa: N802
        path = urllib.parse.urlparse(self.path).path
        if path not in (
            "/control/push",
            "/control/key",
            "/control/channel",
            "/control/pin",
            "/control/restart",
        ):
            self._json({"error": "not found"}, 404)
            return
        if not self._authorized():
            time.sleep(0.2)
            self._json({"error": "unauthorized"}, 401)
            return

        if path == "/control/push":
            data = self._body() or {}
            if bool(data.get("on")):
                ok, err = PUSHER.start(lease=bool(data.get("lease", True)))
                if not ok:
                    self._json({"error": err, "key_set": PUSHER.key_set()}, 409)
                    return
            else:
                PUSHER.stop()
            state = PUSHER.state()
            state.update({"ok": True, "live": HUB.live})
            self._json(state)
            return

        if path == "/control/key":
            data = self._body() or {}
            if not PUSHER.write_key(str(data.get("key", ""))):
                self._json({"error": "invalid-key"}, 400)
                return
            if PUSHER.desired:
                PUSHER.restart()
            self._json({"ok": True, "key_set": True, "key_tail": PUSHER.key_tail()})
            return

        if path == "/control/channel":
            data = self._body() or {}
            ok, err = set_channel(str(data.get("channel", "")))
            if not ok:
                self._json({"error": err}, 400)
                return
            self._json({"ok": True, "channel": CHANNEL})
            return

        if path == "/control/pin":
            data = self._body() or {}
            if not write_pin(str(data.get("text", ""))):
                self._json({"error": "invalid-pin"}, 400)
                return
            HUB.broadcast_stats()
            self._json({"ok": True, "pin": PIN_TEXT})
            return

        # /control/restart
        PUSHER.restart()
        state = PUSHER.state()
        state.update({"ok": True})
        self._json(state)


def main() -> None:
    ensure_token()

    def _term(_signum, _frame) -> None:
        PUSHER.shutdown()
        os._exit(0)

    signal.signal(signal.SIGTERM, _term)
    signal.signal(signal.SIGINT, _term)

    PUSHER.thread.start()
    threading.Thread(target=irc_loop, name="irc", daemon=True).start()
    threading.Thread(target=stats_loop, name="stats", daemon=True).start()
    threading.Thread(target=pusher_loop, name="pusher", daemon=True).start()
    threading.Thread(target=realtime_loop, name="transcend-realtime", daemon=True).start()

    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    log("stage server on http://%s:%d (root %s, channel #%s)" % (HOST, PORT, ROOT, CHANNEL))
    server.serve_forever()


if __name__ == "__main__":
    main()
