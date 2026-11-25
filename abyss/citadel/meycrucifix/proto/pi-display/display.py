#!/usr/bin/env python3
"""MeyCrucifix Pi display + stream supervisor.

Encodes ONE program (screen + webcam PiP + mic) to the local `streamout`
RTSP path at 720p30 (h264_v4l2m2m). Two consumers read it:
  * the TV   — ffplay fullscreen (proven renderer on this Pi)
  * Twitch   — stream_pusher.py relays a copy (isolated; its death can't
               stop the encoder, so the TV never blinks on a Twitch hiccup)

Modes (identical on TV and stream):
  * screen live            -> screen fullscreen + webcam PiP bottom-left (66%)
  * screen drops           -> freeze on the last captured frame, webcam live
  * screen back            -> live composite again
  * screen gone > TIMEOUT  -> webcam fullscreen

Audio is the USB mic (silence fallback if it is unavailable) — never played
on the TV. A thick red border is drawn when the stream is unhealthy (health
file written by stream_pusher.py); no key/health file -> no border.
"""
import json
import os
import subprocess
import sys
import time

SCREEN = os.environ.get("SCREEN_URL", "rtsp://127.0.0.1:8556/screen")
CAM = os.environ.get("CAM_URL", "rtsp://127.0.0.1:8556/cam")
MIC = os.environ.get("MIC_URL", "rtsp://127.0.0.1:8556/mic")
AUDIO_SRC = os.environ.get("AUDIO_SOURCE", "alsa_input.usb-ME6S_c1_ME6S-00.mono-fallback")
STREAMOUT = os.environ.get("STREAM_URL", "rtsp://127.0.0.1:8556/streamout")
FRAME = os.environ.get("FRAME_FILE", os.path.expanduser("~/.cache/meycrucifix/last-frame.png"))
HEALTH = os.environ.get("HEALTH_FILE", os.path.expanduser("~/.cache/meycrucifix/stream-health.json"))
TIMEOUT = int(os.environ.get("SCREEN_TIMEOUT", "120"))
PIP_RATIO = float(os.environ.get("PIP_RATIO", "0.66"))
TITLE = "MeyCrucifix"
DISPLAY = os.environ.get("DISPLAY", ":0")
STREAM_FPS = int(os.environ.get("STREAM_FPS", "15"))   # encoder output rate
CAM_FPS = int(os.environ.get("CAM_FPS", "15"))         # PiP rate (cam is 24)
# Software H.264 with zerolatency has the lowest end-to-end latency (the V4L2
# hardware encoder buffers). Set VIDEO_ENCODER=h264_v4l2m2m to offload the CPU.
VIDEO_ENCODER = os.environ.get("VIDEO_ENCODER", "libx264")
STREAM_HEALTH_STALE = 20
BORDER_T = 16
BORDER_STREAK = 3        # consecutive readings before the border flips (~6s)
RESTART_COOLDOWN = 30    # min seconds between pipeline restarts
DOWN_CONFIRM = 3         # consecutive screen misses before leaving composite

if VIDEO_ENCODER == "h264_v4l2m2m":
    _VENC = ["-c:v", "h264_v4l2m2m", "-b:v", "4500k", "-maxrate", "4500k",
             "-bufsize", "4500k", "-g", str(STREAM_FPS * 2)]
else:
    _VENC = ["-c:v", "libx264", "-preset", "ultrafast", "-tune", "zerolatency",
             "-x264-params", "sync-lookahead=0:rc-lookahead=0:bframes=0:keyint=%d" % (STREAM_FPS * 2),
             "-g", str(STREAM_FPS * 2),
             "-b:v", "4500k", "-maxrate", "4500k", "-bufsize", "4500k"]
STREAM_ENC = _VENC + ["-c:a", "aac", "-b:a", "160k", "-ac", "2", "-ar", "48000",
                      "-fps_mode", "cfr",
                      "-f", "rtsp", "-rtsp_transport", "tcp", STREAMOUT]
# The whole graph runs at the program resolution. 540p holds realtime with
# headroom on the Pi 4; lanczos downscale for sharp text. PiP is ~33% of
# output width, top-right.
SW, SH = 960, 540
CAM_W = int(SW * 0.33) // 2 * 2   # PiP is ~33% of output width (unchanged look)
# The webcam is the laptop's integrated camera (pushed to `cam` as 960x540
# H.264). The PiP keeps the old action-cam box size (640x448 -> 316x221), but
# the crop is CENTRED: the old top-left anchor slid the subject off to the
# right of the PiP.
CAM_CHAIN = "crop=640:448:(iw-640)/2:(ih-448)/2,scale=%d:-2,fps=%d,format=yuv420p" % (CAM_W, CAM_FPS)
BG = "[0:v]scale=%d:%d:flags=lanczos,setsar=1,fps=%d[bg]" % (SW, SH, STREAM_FPS)
OVERLAY = "[bg][c]overlay=W-w-24:24:format=auto,format=yuv420p[v0]"

FF = ["ffmpeg", "-hide_banner", "-loglevel", "warning", "-nostdin"]
RTSP = ["-rtsp_transport", "tcp", "-thread_queue_size", "512", "-fflags", "nobuffer"]
SILENCE = ["-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000"]
# Two live clocks (laptop desktop + Pi mic) feed one mixer and drift; aresample
# compensates gaps/drift so amix never starves. The mic is a ceiling mic in a
# noisy garage: highpass cuts rumble/hum, afftdn removes the steady drone.
ARESAMPLE = "aresample=async=1:min_hard_comp=0.1:first_pts=0"
MIC_DENOISE = os.environ.get("MIC_DENOISE", "1") == "1"
MIC_HIGHPASS = int(os.environ.get("MIC_HIGHPASS", "100"))
_mic = "highpass=f=%d" % MIC_HIGHPASS
if MIC_DENOISE:
    _mic += ",afftdn=nf=-25:nr=12"
MIC_CHAIN = _mic + ",volume=12dB,alimiter=limit=0.95," + ARESAMPLE
# final makeup gain so the mic/desktop are clearly audible on stream
AOUT_GAIN = "volume=10dB,alimiter=limit=0.95"

# Twitch chat box, rendered left of the PiP at the same size.
CHAT = os.environ.get("CHAT", "1") == "1"
CHAT_FILE = os.environ.get("CHAT_FILE", os.path.expanduser("~/.cache/meycrucifix/chat.txt"))
CHAT_FONT = os.environ.get("CHAT_FONT", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
CHAT_W = CAM_W
CHAT_H = int(CAM_W * 448 / 640)          # same box as the cropped cam PiP
_PIP_X = SW - CAM_W - 24
CHAT_X = _PIP_X - 12 - CHAT_W
CHAT_Y = 24
STATS_FILE = os.environ.get("STATS_FILE", os.path.expanduser("~/.cache/meycrucifix/stats.txt"))
# stats text right-justified inside the box: x uses drawtext's text_w
STATS_X = "%d-text_w" % (CHAT_X + CHAT_W - 8)
CHAT_DRAW = (
    "drawbox=x=%d:y=%d:w=%d:h=%d:color=black@0.55:t=fill,"
    "drawtext=fontfile=%s:textfile=%s:reload=1:x=%d:y=%d:"
    "fontcolor=white:fontsize=15:line_spacing=3,"
    "drawtext=fontfile=%s:textfile=%s:reload=1:x=%s:y=%d:fontcolor=white:fontsize=15,"
    "drawtext=fontfile=%s:text='MeyGOD is watching':x=%d:y=%d:fontcolor=white:fontsize=15"
    % (CHAT_X, CHAT_Y, CHAT_W, CHAT_H, CHAT_FONT, CHAT_FILE, CHAT_X + 8, CHAT_Y + 8,
       CHAT_FONT, STATS_FILE, STATS_X, CHAT_Y + CHAT_H - 28,
       CHAT_FONT, CHAT_X + 8, CHAT_Y + CHAT_H - 28))


def _probe(url, sel, timeout):
    try:
        r = subprocess.run(
            ["ffprobe", "-v", "error", "-rtsp_transport", "tcp",
             "-select_streams", sel, "-show_entries", "stream=codec_name",
             "-of", "csv=p=0", "-timeout", "5000000", url],
            capture_output=True, text=True, timeout=timeout)
        return bool(r.stdout.strip())
    except Exception:
        return False


def screen_live():
    return _probe(SCREEN, "v:0", 8)


def cam_live():
    return _probe(CAM, "v:0", 6)


def mic_live():
    # direct Pulse capture (the old mic->RTSP relay published no audio frames)
    try:
        r = subprocess.run(["pactl", "list", "short", "sources"],
                           capture_output=True, text=True, timeout=5)
        return AUDIO_SRC in r.stdout
    except Exception:
        return False


def streamout_live():
    return _probe(STREAMOUT, "v:0", 5)


def stream_unhealthy():
    try:
        with open(HEALTH) as f:
            h = json.load(f)
        if not h.get("enabled", False):
            return False
        if not h.get("ok", False):
            return True
        return (time.time() - h.get("ts", 0)) > STREAM_HEALTH_STALE
    except Exception:
        return False


def _tail(border):
    # [v0] is the program -> chat box -> optional red border -> [v]; split
    parts = []
    src = "[v0]"
    if CHAT:
        parts.append("%s%s[vc]" % (src, CHAT_DRAW))
        src = "[vc]"
    if border:
        parts.append("%sdrawbox=x=0:y=0:w=iw:h=ih:color=red@1.0:t=%d[v]" % (src, BORDER_T))
    else:
        parts.append("%snull[v]" % src)
    parts.append("[v]split=2[vtv][sv]")
    return ";".join(parts)


TV_OUT = ["-f", "nut", "-c:v", "rawvideo", "-pix_fmt", "yuv420p", "-"]


def _video_and_inputs(mode, cam_ok, audio_in):
    """Return (ffmpeg_input_args, filter_core) for the given mode.

    The webcam is optional everywhere: if it is down, composite/frozen run
    without the PiP so a camera failure never takes the stream offline.
    """
    if mode == "composite":
        inputs = RTSP + ["-i", SCREEN]
        mic_idx = 1
        if cam_ok:
            inputs += RTSP + ["-i", CAM]
            mic_idx = 2
        inputs += audio_in
        v = BG + (";[1:v]%s[c];%s" % (CAM_CHAIN, OVERLAY) if cam_ok
                  else ";[bg]format=yuv420p[v0]")
        a = ("[0:a]%s[dsk];[%d:a]%s[m];"
             "[dsk][m]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0[amx];"
             "[amx]%s[aout]" % (ARESAMPLE, mic_idx, MIC_CHAIN, AOUT_GAIN))
        return inputs, v + ";" + a

    if mode == "frozen":
        inputs = ["-loop", "1", "-framerate", "5", "-i", FRAME]
        mic_idx = 1
        if cam_ok:
            inputs += RTSP + ["-i", CAM]
            mic_idx = 2
        inputs += audio_in
        v = BG + (";[1:v]%s[c];%s" % (CAM_CHAIN, OVERLAY) if cam_ok
                  else ";[bg]format=yuv420p[v0]")
        a = "[%d:a]%s[amx];[amx]%s[aout]" % (mic_idx, MIC_CHAIN, AOUT_GAIN)
        return inputs, v + ";" + a

    if mode == "camfull":
        inputs = RTSP + ["-i", CAM] + audio_in
        v = "[0:v]scale=%d:%d:flags=lanczos,setsar=1,fps=%d,format=yuv420p[v0]" % \
            (SW, SH, STREAM_FPS)
        a = "[1:a]%s[amx];[amx]%s[aout]" % (MIC_CHAIN, AOUT_GAIN)
        return inputs, v + ";" + a

    # slate — nothing available but the mic
    inputs = ["-f", "lavfi", "-i", "color=c=0x101010:s=%dx%d:r=%d" % (SW, SH, STREAM_FPS)] + audio_in
    a = "[1:a]%s[amx];[amx]%s[aout]" % (MIC_CHAIN, AOUT_GAIN)
    return inputs, "[0:v]format=yuv420p[v0];" + a


def build(mode, border, cam_ok, audio_in):
    inputs, core = _video_and_inputs(mode, cam_ok, audio_in)
    f = core + ";" + _tail(border)
    return FF + inputs + ["-filter_complex", f, "-map", "[vtv]"] + TV_OUT + \
        ["-map", "[sv]", "-map", "[aout]"] + STREAM_ENC


def start(mode, border, cam_ok):
    env = dict(os.environ, DISPLAY=DISPLAY)
    audio_in = (["-f", "pulse", "-i", AUDIO_SRC]) if mic_live() else SILENCE
    print("display: mode -> %s (border=%s, cam=%s, mic=%s)"
          % (mode, border, cam_ok, "live" if audio_in is not SILENCE else "silence"),
          flush=True)
    here = os.path.dirname(os.path.abspath(__file__))
    err = open(os.path.join(here, "ffmpeg-%s.log" % mode), "w")
    ff = subprocess.Popen(build(mode, border, cam_ok, audio_in), stdout=subprocess.PIPE,
                          stderr=err, env=env)
    ffplay = subprocess.Popen(
        ["ffplay", "-hide_banner", "-loglevel", "warning", "-fs", "-an",
         "-fflags", "nobuffer", "-flags", "low_delay", "-framedrop", "-sync", "video",
         "-window_title", TITLE, "-i", "-"],
        stdin=ff.stdout,
        stderr=open(os.path.join(here, "ffplay-%s.log" % mode), "w"),
        env=env)
    if ff.stdout is not None:
        ff.stdout.close()
    return [ff, ffplay]


def stop(procs):
    for p in procs:
        if p.poll() is None:
            p.terminate()
    for p in procs:
        try:
            p.wait(timeout=5)
        except subprocess.TimeoutExpired:
            p.kill()


def alive(procs):
    return all(p.poll() is None for p in procs)


def temp_c():
    try:
        with open("/sys/class/thermal/thermal_zone0/temp") as f:
            return int(f.read().strip()) / 1000.0
    except Exception:
        return 0.0


def main():
    os.makedirs(os.path.dirname(FRAME), exist_ok=True)
    mode = None
    cam_ok = False
    border = False
    frozen_since = 0.0
    procs = []
    last_temp_log = 0
    last_restart = 0.0
    border_streak = 0
    border_seen = False
    live_confirmed = None
    up_streak = down_streak = 0
    cam_confirmed = None
    cam_up = cam_down = 0

    while True:
        # screen liveness (debounced: DOWN_CONFIRM misses to go down)
        raw_live = screen_live()
        if raw_live:
            up_streak += 1
            down_streak = 0
        else:
            down_streak += 1
            up_streak = 0
        if live_confirmed is None:
            live_confirmed = raw_live
        elif not live_confirmed and up_streak >= 1:
            live_confirmed = True
        elif live_confirmed and down_streak >= DOWN_CONFIRM:
            live_confirmed = False
        live = live_confirmed

        # webcam liveness (debounced: quick to recover, 2 misses to drop)
        raw_cam = cam_live()
        if raw_cam:
            cam_up += 1
            cam_down = 0
        else:
            cam_down += 1
            cam_up = 0
        if cam_confirmed is None:
            cam_confirmed = raw_cam
        elif not cam_confirmed and cam_up >= 1:
            cam_confirmed = True
        elif cam_confirmed and cam_down >= 2:
            cam_confirmed = False
        new_cam = cam_confirmed

        frame_ok = os.path.exists(FRAME)
        want = mode

        if live:
            want = "composite"
        elif mode is None or mode == "composite":
            want = "frozen" if frame_ok else ("camfull" if new_cam else "slate")
        elif mode == "frozen":
            if time.time() - frozen_since > TIMEOUT and new_cam:
                want = "camfull"
            elif not frame_ok and not new_cam:
                want = "slate"
            else:
                want = "frozen"
        elif mode == "camfull":
            want = "camfull" if new_cam else ("frozen" if frame_ok else "slate")
        elif mode == "slate":
            want = "camfull" if new_cam else ("frozen" if frame_ok else "slate")

        if want == "frozen" and mode != "frozen":
            frozen_since = time.time()

        # Offline indication is TV-only (tv_border.py) — the encoder draws no
        # border, so nothing here touches the Twitch feed. Border arg stays
        # False; kept in the builder for the drawbox-less path.
        if want != mode or new_cam != cam_ok:
            stop(procs)
            mode = want
            cam_ok = new_cam
            border = False
            procs = start(mode, border, cam_ok)
            last_restart = time.time()
        elif procs and not alive(procs):
            stop(procs)
            mode = None
            time.sleep(1)
            continue

        now = time.time()
        if now - last_temp_log > 3600:
            print("display: temp %.1fC load %s" %
                  (temp_c(), open("/proc/loadavg").read().split()[0]), flush=True)
            last_temp_log = now

        time.sleep(2)


if __name__ == "__main__":
    sys.exit(main())
