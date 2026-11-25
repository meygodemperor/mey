#!/usr/bin/env python3
"""MeyCrucifix — set the Twitch stream title to today's Crucify labor/day.

Title canon (this deployment):
    L{labor:02d}D{day:02d} | 12 Labors Of GodEmperorJesus

labor/day are computed from LABOR_START (2026-07-01) against the current
date in Africa/Johannesburg (SAST), so the rollover happens at SAST midnight
regardless of the Pi's own timezone. Idempotent: if the title already
matches, nothing is sent.

Credentials live in ~/.config/meycrucifix/twitch.json (0600): client_id,
client_secret, broadcaster_id, access_token, refresh_token. The access token
is refreshed on every run and the file rewritten.
"""
import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import date, datetime
from zoneinfo import ZoneInfo

LABOR_START = date(2026, 7, 1)
SERIES = "12 Labors Of GodEmperorJesus"
CONF = os.path.expanduser("~/.config/meycrucifix/twitch.json")
TZ = ZoneInfo("Africa/Johannesburg")


def compute_title(today: date) -> str:
    day = (today - LABOR_START).days + 1
    labor = ((today - LABOR_START).days // 180) + 1
    return "L%02dD%02d | %s" % (labor, day, SERIES)


def post_form(url, data):
    body = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(url, data=body, method="POST")
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def api(method, url, token, client_id, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={
        "Authorization": "Bearer " + token, "Client-Id": client_id,
        "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        body = r.read()
        return json.loads(body) if body else {}


def main():
    with open(CONF) as f:
        c = json.load(f)

    # refresh the access token every run
    tok = post_form("https://id.twitch.tv/oauth2/token", {
        "client_id": c["client_id"], "client_secret": c["client_secret"],
        "grant_type": "refresh_token", "refresh_token": c["refresh_token"]})
    c["access_token"] = tok["access_token"]
    if tok.get("refresh_token"):
        c["refresh_token"] = tok["refresh_token"]
    with open(CONF, "w") as f:
        json.dump(c, f, indent=2)
    os.chmod(CONF, 0o600)

    want = compute_title(datetime.now(TZ).date())

    ch = api("GET", "https://api.twitch.tv/helix/channels?broadcaster_id=%s"
             % c["broadcaster_id"], c["access_token"], c["client_id"])
    current = (ch["data"][0].get("title") or "") if ch.get("data") else ""

    if current == want:
        print("title unchanged: %s" % want)
        return

    api("PATCH", "https://api.twitch.tv/helix/channels?broadcaster_id=%s"
        % c["broadcaster_id"], c["access_token"], c["client_id"],
        {"title": want})
    print("title set: %r -> %r" % (current, want))


if __name__ == "__main__":
    sys.exit(main())
