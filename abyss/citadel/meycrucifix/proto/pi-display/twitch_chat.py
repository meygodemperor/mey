#!/usr/bin/env python3
"""MeyCrucifix — Twitch chat reader + stream stats.

Anonymous IRC reader for #TWITCH_CHANNEL (no auth) writes the last few
messages to CHAT_FILE; a stats poller uses an app access token (from
~/.config/meycrucifix/twitch.json) to write the current viewer count to
STATS_FILE. Stdlib only. Isolated from the stream pipeline.
"""
import collections
import json
import os
import re
import socket
import textwrap
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

CHANNEL = os.environ.get("TWITCH_CHANNEL", "godemperorjesus").lower().lstrip("#")
OUT = os.environ.get("CHAT_FILE", os.path.expanduser("~/.cache/meycrucifix/chat.txt"))
STATS = os.environ.get("STATS_FILE", os.path.expanduser("~/.cache/meycrucifix/stats.txt"))
CONF = os.environ.get("TWITCH_CONF", os.path.expanduser("~/.config/meycrucifix/twitch.json"))
LOG = os.environ.get("CHAT_LOG", os.path.expanduser("~/.cache/meycrucifix/chat.log"))
HOST, PORT = "irc.chat.twitch.tv", 6667
NICK = "justinfan660660"
MAX_LINES = 8
WRAP = 38

# "AI viewers for sale" bots obfuscate by spacing/casing (e.g. "Ai vIewers",
# "streamboo . Com"). Normalise the text, then match on keyword/domain.
_SPAM_TOKENS = (
    "aiviewer", "viewer", "follower", "streamboo", "twitchstar",
    "buyview", "cheapview", "boostview", "growview", "getview", "primeview",
    "streamboost", "viewerstore", "followerstore",
)
_DOMAIN_RE = re.compile(
    r"\b[a-z0-9-]{2,}\s*[.]\s*(com|net|org|tv|gg|io|xyz|ru|cc|click|link|site|store|shop)\b",
    re.IGNORECASE)


def is_spam(text):
    norm = re.sub(r"[^a-z0-9]", "", text.lower())
    if any(tok in norm for tok in _SPAM_TOKENS):
        return True
    if _DOMAIN_RE.search(text):
        return True
    return False


def log(msg):
    try:
        with open(LOG, "a") as f:
            f.write("%s %s\n" % (time.strftime("%H:%M:%S"), msg))
    except OSError:
        pass


def _atomic(path, text):
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        f.write(text)
    os.replace(tmp, path)


def write(lines):
    _atomic(OUT, "twitch chat\n" + ("\n".join(lines) if lines else "(quiet)"))


def app_token(cid, secret):
    body = urllib.parse.urlencode({
        "client_id": cid, "client_secret": secret,
        "grant_type": "client_credentials"}).encode()
    req = urllib.request.Request("https://id.twitch.tv/oauth2/token",
                                 data=body, method="POST")
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)["access_token"]


def stats_loop():
    try:
        with open(CONF) as f:
            c = json.load(f)
        cid, secret = c["client_id"], c["client_secret"]
    except Exception as e:                       # noqa: BLE001
        log("stats: no credentials (%s)" % e)
        _atomic(STATS, "stats: n/a")
        return
    token = None
    url = "https://api.twitch.tv/helix/streams?user_login=%s" % CHANNEL
    while True:
        try:
            if token is None:
                token = app_token(cid, secret)
            req = urllib.request.Request(url, headers={
                "Authorization": "Bearer " + token, "Client-Id": cid})
            try:
                with urllib.request.urlopen(req, timeout=20) as r:
                    d = json.load(r)
            except urllib.error.HTTPError as he:
                if he.code == 401:
                    token = app_token(cid, secret)
                    continue
                raise
            if d.get("data"):
                _atomic(STATS, "viewers: %d" % d["data"][0]["viewer_count"])
            else:
                _atomic(STATS, "(offline)")
        except Exception as e:                   # noqa: BLE001
            log("stats: %s" % e)
        time.sleep(60)


def session(lines):
    s = socket.create_connection((HOST, PORT), timeout=90)
    s.sendall(b"PASS SCHMOOPIIE\r\n")
    s.sendall(("NICK %s\r\n" % NICK).encode())
    s.sendall(("JOIN #%s\r\n" % CHANNEL).encode())
    log("joined #%s" % CHANNEL)
    buf = b""
    while True:
        data = s.recv(4096)
        if not data:
            raise IOError("connection closed")
        buf += data
        while b"\r\n" in buf:
            raw, buf = buf.split(b"\r\n", 1)
            line = raw.decode("utf-8", "ignore")
            if line.startswith("PING"):
                s.sendall(b"PONG :tmi.twitch.tv\r\n")
            elif " PRIVMSG " in line:
                try:
                    prefix, rest = line.split(" PRIVMSG ", 1)
                    nick = prefix[1:].split("!", 1)[0]
                    text = rest.split(" :", 1)[1]
                    text = "".join(ch for ch in text if ch.isprintable())
                    if is_spam(text):
                        log("blocked spam from %s" % nick)
                        continue
                    lines.extend(textwrap.wrap("%s: %s" % (nick, text), WRAP) or [nick])
                    write(list(lines))
                except (IndexError, ValueError):
                    pass


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    log("reader starting")
    write([])
    threading.Thread(target=stats_loop, daemon=True).start()
    lines = collections.deque(maxlen=MAX_LINES)
    while True:
        try:
            session(lines)
        except Exception as e:                   # noqa: BLE001 - keep alive
            log("reconnect: %s" % e)
            time.sleep(5)


if __name__ == "__main__":
    main()
