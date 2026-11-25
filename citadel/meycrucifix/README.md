# MeyCrucifix stage

The Pi's screen **is** the Twitch program. A local web interface renders the
MeyAvatar broadcast slate — screen share, chat, webcam, festival strip and
countdown — in a fullscreen Chromium kiosk, and ffmpeg records that screen to
Twitch. No compositor, no burned-in drawtext: what you see on the TV is what
the audience sees.

Channel: **twitch.tv/meygodemperor** (`TWITCH_CHANNEL` defaults to it; the
chat bridge reads that channel and `stream_pusher.py` pushes with the key in
`~/.config/meycrucifix/twitch.env`). The OAuth login is `meygodemperor`
(user id `1609983592`); the old `godemperorjesus` channel is offline.

```
laptop  screen.sh (960×540 + desktop audio) ─┐
        webcam.sh (640×360)                   │ RTSP
                                           v
Pi  camrelay MediaMTX :8556 ──HLS :8890──► Chromium kiosk 1280×720
     ▲                                        │  (this stage)
     │                                        │
     └──── ffmpeg x11grab :0.0 ◄──────────────┘
             + desktop audio + USB mic → amix
             → h264_v4l2m2m → RTSP streamout
             → stream_pusher.py -c:v copy → Twitch RTMP
                                              └── HDMI → TV (same pixels)
```

## Layout

```
stage/   @meycrucifix/stage — Vite + React, self-contained
  src/vendored/   eye, wordmark, countdown, static gateway — copied from @meymatrix/ui, trimmed
  src/stage.tsx   the 16:9 slate (stream | chat rail | strip | camera)
  src/feeds.tsx   HLS player + stall watchdog + offline fallback
  src/chat.ts     SSE client + pushing/live/failing state
  src/offline-gateway.tsx   offline Transcend board + useTranscendToday (60 s poll)
host/    laptop publishers, run as systemd user services
  screen.sh       desktop + monitor audio → RTSP screen
  webcam.sh       integrated camera → RTSP cam
tray/    @meycrucifix/tray — GTK3 AppIndicator controller
  meycrucifix_tray/  controller, window, Pi control, Twitch OAuth, shutter
pi/
  server.py       static bundle + /events SSE + /health + /transcend-today + /control (stdlib only)
  capture.sh      x11grab + audio mix → h264_v4l2m2m → RTSP streamout
  run-stage.sh    boot launcher: mode, server, kiosk, capture
  restart-stage.sh clean restart from the laptop (stop, verify clean, start)
  audio-watchdog.sh  restarts the capture when streamout goes silent or unreadable
  install.sh      autostart patch + control token (Pi)
  deploy.sh       build + rsync from the dev machine
  stream_pusher.py  local streamout → Twitch RTMP (copy, isolated)
```

## Resolution

The TV renders the stage at **1280×720**; the Twitch program is **960×540@20**
at ~3 Mbps. `capture.sh` captures the 720p stage, scales it to 540p and feeds
`h264_v4l2m2m`; the TV stays sharp and the Pi 4 keeps headroom for the HLS
player. The laptop feeds are 854×480@15 (screen) and 480×270@15 (webcam);
larger feeds push Chromium's software HLS decode to the point where the video
panels update at ~1 fps and the Pi hits load 11 / 77 °C. 1080p x11grab + the
hardware encoder tops out at ~21 fps on this Pi, which is why 720p was the old
ceiling and 540p is the new stream.

`STAGE_OUT_SIZE` (default `960x540`), `STAGE_BITRATE` (default `3000k`) and
`STAGE_FPS` (default 20; use 15 if the Pi runs hot) override this.

## Build

```sh
cd citadel/meycrucifix/stage
pnpm install --ignore-workspace   # the stage is an appliance, isolated from the docs workspace
pnpm build                        # -> dist/  (~240 KB gzip, fonts included)
```

## Deploy

```sh
cd citadel/meycrucifix/pi
./deploy.sh                       # build + rsync dist and runtime to the Pi
ssh will@192.168.2.114 '~/meycrucifix-stage/install.sh'   # autostart + control token
cd ../host && ./install.sh        # screen/webcam user services
cd ../tray && ./install.sh        # pair the tray, autostart, host feeds
```

`install.sh` backs up `~/.config/openbox/autostart`, comments the festival
countdown line, and appends the stage launcher. Rollback is uncommenting that
one line.

The pusher is owned by `server.py` and starts **off**. The tray (or
`go-live.sh` / `go-offline.sh`) controls it through the authenticated control
API. The tray also stops the broadcast if it disappears for 45 seconds (lease).

## Headless

If no display is attached (TV off), KMS falls back to 320×200 and Chromium
cannot create an EGL surface. `run-stage.sh` handles both: it forces an
`xrandr --fb 1280x720` framebuffer and launches Chromium with `--disable-gpu`
when no connector is connected. The station keeps encoding, so a reboot with
the TV off still produces a valid program.

## Endpoints

- `http://127.0.0.1:8900/` — the stage
- `http://127.0.0.1:8900/?demo=1` — mock content (countdown page + cape still +
  simulated chat), no feeds or Twitch needed
- `http://127.0.0.1:8900/?media=http://127.0.0.1:8890` — media base override
- `/events` — SSE: `{type:"chat"}` and `{type:"stats"}`
- `/health` — `{ok, uptime, chat, live, pushing, failing, push_note, key_set, viewers, clients, channel}`
- `/control/state` — bearer-authenticated state for the tray
- `POST /control/push` `{on, lease}` — start/stop the Twitch pusher
- `POST /control/key` `{key}` — write `twitch.env` (0600) and restart the pusher if live

The control token is `~/.config/meycrucifix/control.token` (0600). The static
stage is LAN-reachable (`STAGE_HOST=0.0.0.0` in `run-stage.sh`) so the laptop
can preview it; set `STAGE_HOST=127.0.0.1` to lock it down.

## Notes

- Chat is anonymous Twitch IRC (`justinfan…`) read by `server.py`, with the
  old spam filter. Viewer count comes from Helix only when
  `~/.config/meycrucifix/twitch.json` exists; otherwise the stamp is omitted.
  The tray's OAuth session is for channel settings and the stream key, not chat.
- Audio is best-effort: desktop + mic, mic only, desktop only, then silence.
  The `aresample` before `amix` is not optional — two independent clocks drift.
- The transcendence rays are **removed** from the appliance. They were a
  full-screen animated repaint behind mostly opaque panels; the paper and grain
  stay. The living MeyEye stays.
- The encoder is pinned to `-pix_fmt yuv420p`. Without it the V4L2 encoder
  auto-negotiates a format with swapped U/V when fed x11grab's BGR0: the local
  TV is fine, the Twitch stream turns orange blue.
- The stage's HLS player is pinned to ~1 s live latency
  (one 2 s target duration); the mic delay in `capture.sh` is 2 s to match.
  Changing one without the other breaks lip sync.
- The mic and desktop audio are delayed (`STAGE_MIC_DELAY_MS` ~2000,
  `STAGE_DESK_DELAY_MS` ~1800) to match the HLS video. Webcam + mic sync is the
  priority.
- The host feeds are 854×480@15 and 480×270@15. Bigger feeds make Chromium's
  software HLS decode the bottleneck; the video panels then look like a
  slideshow while the UI stays smooth.
- The stage is a kiosk appliance; it is not deployed to Vercel. The control API
  is token-protected and intended for the LAN only.
