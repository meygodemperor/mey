# MeyCrucifix proto — PC screen feed + TV viewer (MVP)

MeyCrucifix is the stream-controller enterprise: the Raspberry Pi
(`meycrucifixpi`, hostname `tvpi`)
routes, and this PC pushes its screen (+ desktop audio) so the feed is live
whenever the computer is on. The Pi shows screen + webcam on its TV.

## Topology

```
this PC (192.168.2.150, X11 :1, RTX 2050 NVENC)
  ├─ screen.sh: x11grab 1080p + pulse monitor → scale 720p15 → h264_nvenc/aac
  │    → RTSP TCP push of path `screen`. All laptop encoding happens here.
  └─ webcam.sh: integrated camera MJPG 960x540@30 → -r 15 → h264_nvenc
       (video only) → RTSP TCP push of path `cam`. Replaces the retired
       external action cam; the laptop encodes it, so the Pi only receives.
       └─ Pi meycrucifixpi (tvpi.local, WiFi) camrelay docker (MediaMTX :8556)
            ├─ paths `screen`, `cam`, `mic` (publishers) + `streamout`
            └─ display.py (pi-display/): ONE ffmpeg program —
                 screen fullscreen + webcam PiP (top-right, centred crop) +
                 Twitch chat box + mic, fanned out to the TV (ffplay
                 fullscreen) and to `streamout` → stream_pusher.py → Twitch.
                 A red TV-only border marks an unhealthy stream.
```

Watch from the PC (stays on home WiFi):

```sh
./watch.sh screen   # ffplay rtsp://tvpi.local:8556/screen
./watch.sh cam
```

## Files

- `screen.sh` — the sender. Env: `PI`, `RTSP_PORT`, `PATH_NAME`,
  `DISPLAY`, `AUDIO_SOURCE` (`none` = video-only), `OUT_W`/`OUT_H`/`FRAMERATE`
  (default 1280x720@30 — scaled on the laptop so the Pi only receives).
- `webcam.sh` — the laptop webcam sender (path `cam`). Env: `PI`,
  `RTSP_PORT`, `PATH_NAME`, `CAM_DEV` (`/dev/video0`), `OUT_W`/`OUT_H`
  (960x540), `FRAMERATE` (15). MJPG → `h264_nvenc`, video only. Always live
  (no VLC pause). Replaces the retired external action cam.
- `meycrucifix-screen.service`, `meycrucifix-webcam.service` — systemd user
  units (restart always).
- `install.sh` — links + enables both units, turns on linger.
- `watch.sh` — ffplay helper (`screen` | `cam`).
- `pi-display/` — the live TV + Twitch pipeline (`display.py` supervisor,
  chat reader, TV border, stream pusher). Deploy `publish.sh` (also rewrites
  the Pi's camrelay config), then restart the supervisor.
- `viewer/` — the earlier HLS page + kiosk MVP, superseded by `pi-display/`.

  - `index.html` — fullscreen screen + cam PiP, offline overlays, HUD with
    per-feed playback position (`S:`/`C:` + decoded frames + reconnects),
    stall watchdog (clock + decoded-frames, ~8s) that re-attaches a stuck
    feed, and a 10s telemetry beacon (logged by the file server, so health
    is visible without capturing the TV).
  - `vendor/hls.min.js` — vendored hls.js (no CDN dependency on the TV).
  - `cam264.sh` — the old Pi-side transcode of the action-cam `cam` → `cam264`
    (retired with the action cam; the laptop now encodes and pushes `cam`).
  - `systemd/` — Pi user units `meycrucifix-viewer` (HTTP :8901) +
    `meycrucifix-cam264` (transcode).
  - `publish.sh` — deploys viewer/ to the Pi, enables linger + services.

## Bring-up

1. Pi: `~/camrelay/mediamtx.yml` — every path `publisher` (`screen`, `cam`,
   `mic`, `streamout`); `sudo docker restart camrelay`.
2. PC manual test: `./screen.sh` → `./watch.sh screen`; `./webcam.sh` →
   `./watch.sh cam` (expect ~1–2s latency).
3. PC always-on: `./install.sh`, then
   `systemctl --user status meycrucifix-screen meycrucifix-webcam`.

## Troubleshooting

- `404 Not Found` on watch = Pi has no `screen` path yet → step 1.
- No audio device = PipeWire monitor name changed → `wpctl status`, set `AUDIO_SOURCE`.
- NVENC fails headless → fallback: `-c:v libx264 -preset veryfast`
  (edit `screen.sh`, or set `AUDIO_SOURCE=none` to isolate).

## Pi notes

- `camrelay` runs `bluenviron/mediamtx:latest`, restart policy
  `unless-stopped`, mounts `~/camrelay/mediamtx.yml → /mediamtx.yml`.
- MediaMTX logs in **UTC** (container has no TZ); the Pi wall clock is BST
  (UTC+1) — subtract an hour when correlating with `date`.
- TV kiosk: `~/.config/openbox/autostart` launches chromium `--kiosk` at
  `http://127.0.0.1:8901/` (was the MeyStream stage URL, replaced).
- MeyStream native stack (`/opt/meystream`, ports 8554/8888/8889) was retired
  2026-10-12 — MeyCrucifix succeeds it; `citadel/meystream/` in this repo is
  the inspiration copy. `cam-watchdog.service` (camera WiFi) is now redundant —
  it kept the Pi joined to the retired action camera.

## Audio chain (learned the hard way)

- Desktop audio is captured on the **PC** (sink monitor) and sent on the
  `screen` RTSP path; the Pi mixes it with the **mic** (direct Pulse capture)
  via `aresample=async=1:min_hard_comp=0.1:first_pts=0` → `amix`. The
  `aresample` is essential: two independent clocks drift and `amix` starves
  without it (symptom: audio "works" then dies after seconds).
- Two traps that cost real time:
  1. A **muted** sink monitor reads as digital silence — unmute the monitor
     source (`wpctl set-mute <id> 0`), not just the sink.
  2. Verifying live AAC with `ffmpeg -c copy out.m4a` reads as **empty/288
     bytes** even when audio is fine (the ipod muxer needs extradata). Always
     verify with **decode** (`-f wav -` then `volumedetect`), never `-c copy`.
- Stream health requires **audio** liveness, not just mux progress (video
  frames keep the mux moving with dead audio).

