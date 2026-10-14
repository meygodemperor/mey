#!/usr/bin/env python3
"""MeyCrucifix — TV-only offline border.

Draws a thick red frame around the TV (four always-on-top borderless ffplay
windows showing a solid red image) whenever the stream health file says the
stream is down. Entirely decoupled from the encoder: toggling it never touches
the encoder, streamout, or the Twitch push — unlike the old in-graph border
which restarted the encoder and kept Twitch offline.

Health is read from the same JSON stream_pusher.py writes.
"""
import json
import os
import subprocess
import time

HEALTH = os.environ.get("HEALTH_FILE", os.path.expanduser("~/.cache/meycrucifix/stream-health.json"))
DISPLAY = os.environ.get("DISPLAY", ":0")
CACHE = os.path.expanduser("~/.cache/meycrucifix")
PNG = os.path.join(CACHE, "border-red.png")
STALE = 20
THICK = 18
SCREEN_W = int(os.environ.get("SCREEN_W", "1920"))
SCREEN_H = int(os.environ.get("SCREEN_H", "1080"))


def make_png():
    os.makedirs(CACHE, exist_ok=True)
    if os.path.exists(PNG):
        return
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
         "-f", "lavfi", "-i", "color=c=red:s=64x64", "-frames:v", "1", PNG],
        check=False)


def bar(lx, ty, w, h):
    return subprocess.Popen(
        ["ffplay", "-hide_banner", "-loglevel", "error", "-an",
         "-noborder", "-alwaysontop", "-left", str(lx), "-top", str(ty),
         "-x", str(w), "-y", str(h), "-loop", "1000000", "-i", PNG],
        env=dict(os.environ, DISPLAY=DISPLAY))


def bars():
    return [
        bar(0, 0, SCREEN_W, THICK),                          # top
        bar(0, SCREEN_H - THICK, SCREEN_W, THICK),           # bottom
        bar(0, 0, THICK, SCREEN_H),                          # left
        bar(SCREEN_W - THICK, 0, THICK, SCREEN_H),           # right
    ]


def unhealthy():
    try:
        with open(HEALTH) as f:
            h = json.load(f)
        if not h.get("enabled", False):
            return False
        if not h.get("ok", False):
            return True
        return (time.time() - h.get("ts", 0)) > STALE
    except Exception:
        return False


def stop(procs):
    for p in procs:
        if p.poll() is None:
            p.terminate()
    for p in procs:
        try:
            p.wait(timeout=3)
        except subprocess.TimeoutExpired:
            p.kill()


def main():
    make_png()
    procs = []
    showing = False
    while True:
        down = unhealthy()
        if down and not showing:
            procs = bars()
            showing = True
        elif not down and showing:
            stop(procs)
            procs = []
            showing = False
        elif showing:
            # restart any bar that died
            if any(p.poll() is not None for p in procs):
                stop(procs)
                procs = bars()
        time.sleep(2)


if __name__ == "__main__":
    main()
