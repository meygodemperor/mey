#!/usr/bin/env python3
"""MeyCrucifix stream pusher — relays the local `streamout` path to Twitch.

Isolated from the TV pipeline on purpose: if Twitch stalls or the RTMP drops,
only this process dies and the supervisor restarts it with backoff. It writes
stream health to ~/.cache/meycrucifix/stream-health.json every few seconds;
the display reads that to paint the red offline border.

Reads TWITCH_KEY from the environment. With no key it records health as
disabled and exits (no border, TV unaffected).

Usage: TWITCH_KEY=... python3 stream_pusher.py
"""
import json
import os
import socket
import subprocess
import sys
import threading
import time

KEY = os.environ.get("TWITCH_KEY", "").strip()
STREAM = os.environ.get("STREAM_URL", "rtsp://127.0.0.1:8556/streamout")
HEALTH = os.environ.get("HEALTH_FILE", os.path.expanduser("~/.cache/meycrucifix/stream-health.json"))
LOG = os.environ.get("PUSHER_LOG", os.path.expanduser("~/.cache/meycrucifix/stream-pusher.log"))
STALL = 15            # s of no bitrate progress => unhealthy
LOG_MAX = 2 * 1024 * 1024

FF = ["ffmpeg", "-hide_banner", "-loglevel", "warning", "-nostdin",
      "-rtsp_transport", "tcp", "-fflags", "+nobuffer+genpts+igndts",
      "-flags", "low_delay",
      "-i", STREAM,
      "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2",
      "-avoid_negative_ts", "make_zero",
      "-flvflags", "no_duration_filesize", "-f", "flv",
      "-progress", "pipe:1", "-nostats"]


def ingest_url() -> str:
    """Twitch ingest URL forced to IPv4.

    This Pi has no IPv6 default route, but live.twitch.tv publishes AAAA
    records ahead of its A records. ffmpeg's RTMP opener was taking the IPv6
    address and failing with EIO instead of falling back to IPv4. Resolve the
    A record explicitly for every attempt; the IP pool is not stable enough to
    hardcode.
    """
    host = os.environ.get("TWITCH_INGEST_HOST", "live.twitch.tv")
    try:
        endpoint = socket.gethostbyname(host)
    except OSError:
        endpoint = host
    return "rtmp://%s/app/%s" % (endpoint, KEY)


def rotate():
    try:
        if os.path.getsize(LOG) > LOG_MAX:
            os.replace(LOG, LOG + ".1")
    except OSError:
        pass


def write_health(ok, enabled=True, reconnects=0, note=""):
    tmp = HEALTH + ".tmp"
    with open(tmp, "w") as f:
        json.dump({"ok": ok, "enabled": enabled, "ts": time.time(),
                   "reconnects": reconnects, "note": note}, f)
    os.replace(tmp, HEALTH)


def audio_live() -> bool:
    """True if the local streamout is currently carrying decodable audio.

    The mux progress in run_once advances on video alone, so it cannot see an
    audio-only outage. Decode 1s of the audio track and require frames.
    """
    try:
        r = subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-nostdin",
             "-rtsp_transport", "tcp", "-i", STREAM, "-t", "1",
             "-map", "0:a:0", "-f", "null", "-"],
            capture_output=True, text=True, timeout=8)
        return r.returncode == 0
    except Exception:
        return False


def run_once(reconnects):
    """Run one ffmpeg attempt; return when it ends or stalls."""
    logf = open(LOG, "ab", buffering=0)
    proc = subprocess.Popen(FF + [ingest_url()], stdout=subprocess.PIPE, stderr=logf)
    last = [time.time()]

    def reader():
        for raw in proc.stdout:
            line = raw.decode(errors="ignore")
            if line.startswith(("out_time=", "out_time_us=", "out_time_ms=")):
                last[0] = time.time()

    th = threading.Thread(target=reader, daemon=True)
    th.start()

    stalled = False
    tick = 0
    audio_ok = True
    while proc.poll() is None:
        # re-check audio every ~30s (the mux can look healthy with dead audio)
        if tick % 10 == 0:
            audio_ok = audio_live()
        write_health(ok=audio_ok, reconnects=reconnects,
                     note="" if audio_ok else "no-audio")
        tick += 1
        time.sleep(3)
        if time.time() - last[0] > STALL:
            stalled = True
            proc.terminate()
            break

    try:
        proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()
    logf.close()
    return stalled


def main():
    os.makedirs(os.path.dirname(HEALTH), exist_ok=True)
    if not KEY:
        write_health(ok=False, enabled=False, note="no-key")
        print("stream-pusher: no TWITCH_KEY — streaming disabled", flush=True)
        return 0

    rotate()
    print("stream-pusher: starting", flush=True)
    reconnects = 0
    backoff = 2
    while True:
        stalled = run_once(reconnects)
        reconnects += 1
        write_health(ok=False, enabled=True, reconnects=reconnects,
                     note="stalled" if stalled else "ended")
        print("stream-pusher: attempt ended (%s), reconnect #%d in %ds"
              % ("stalled" if stalled else "ended", reconnects, backoff), flush=True)
        rotate()
        time.sleep(backoff)
        backoff = min(backoff * 2, 10)


if __name__ == "__main__":
    sys.exit(main())
