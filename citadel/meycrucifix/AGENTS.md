# AGENTS.md — MeyCrucifix

Project context for agents working in `citadel/meycrucifix`. Read this before
touching anything; the global `/mey/AGENTS.md` still applies on top.

## What this is

The **Pi's screen is the Twitch program**. A local web interface (the *stage*)
renders the MeyAvatar broadcast slate — screen share, chat, webcam, festival
strip and countdown — in a fullscreen Chromium kiosk on a Raspberry Pi 4. An
ffmpeg capture records that screen, mixes the audio, and pushes it to Twitch.
There is no compositor and no burned-in overlay: what the TV shows is exactly
what the audience sees.

It is an **appliance**, not a website. Nothing here is deployed to Vercel, and
the whole stack is designed to boot unattended and recover by itself.

```
laptop  tray (GTK) ─── HTTP /control ───────────────┐
        screen.sh (960×540 + desktop audio) ─┐         │
        webcam.sh (640×360)                   │ RTSP    │
                                           v         v
Pi  camrelay MediaMTX :8556 ──HLS :8890──► Chromium kiosk 1280×720
     ▲                                        │  (stage/)
     │                                        │
     └──── ffmpeg x11grab :0.0 ◄──────────────┘
             + desktop audio + USB mic → amix         server.py owns the pusher
             → h264_v4l2m2m → RTSP streamout          ↓
             → stream_pusher.py -c:v copy → Twitch RTMP
                                              └── HDMI → TV (same pixels)
```

Channel: **twitch.tv/meygodemperor** (`TWITCH_CHANNEL`, login
`meygodemperor`, OAuth user id `1609983592`). The old `godemperorjesus`
channel (id `1517668000`) is offline; the tray follows the OAuth login.

## The one rule

If it is on the stage, it is on stream. There is no separate overlay layer, so
every layout change is a broadcast change. Keep the slate at 16:9 and keep the
layout inside `.mey-stream-stage`.

## Map

```
stage/                     @meycrucifix/stage — Vite + React, self-contained
  src/stage.tsx            the slate: stream | chat rail | strip | camera
  src/stage.css            the whole stage; tokens, grid, panels, chat, strip
  src/main.tsx             live vs ?demo=1 wiring, ?debug=1 overlay
  src/feeds.tsx            HLS player + 4 s stall watchdog + offline fallback
  src/chat.ts              SSE chat + channel/push state machine + pin state
  src/stream-chat.tsx      chat rail (header state, pinned line, messages)
  src/pinned.tsx           DEFAULT_PIN + $meygateway$ token -> styled lockup
  src/offline-gateway.tsx  OfflineGateway + useTranscendToday (60 s poll)
  src/offline-gateway.css  offline panel fit (panel-relative, porcelain)
  src/vendored/gateway/   static MeyGateway (emblems, layout, board, tags)
  src/festival*.tsx        strip, lockup, canon date
  src/vendored/            sun eye, transcendence wordmark, countdown (copied)
  src/fonts/               Oswald, Space Grotesk, Chakra Petch, My Soul, Asimovian, Ruthless
  public/camera-offline.jpg  colour founder still (camera fallback)
  public/cape.jpg            B&W still (legacy/demo)
host/                      laptop publishers (systemd user services)
  screen.sh                desktop + monitor audio → RTSP screen (VLC pauses)
  webcam.sh                integrated camera → RTSP cam (privacy pause aware)
  *.service                the two user units
  install.sh               link/enable the units
pi/
  server.py                static + /events SSE + /health + /transcend-today + /control/*, stdlib only
  supabase.env             (Pi only, 0600) SUPABASE_URL/KEY + TRANSCEND_USER_ID for the board proxy
  capture.sh               x11grab + audio mix → h264_v4l2m2m → RTSP streamout
  audio-watchdog.sh        restarts capture when streamout loses audio packets
  run-stage.sh             boot launcher + supervisor (mode, server, kiosk,
                           capture, audio watchdog)
  stream_pusher.py         streamout → Twitch RTMP (video copy, audio AAC)
  install.sh               autostart patch + control token (runs on the Pi)
  deploy.sh                build + rsync from the dev machine
  go-live.sh/go-offline.sh CLI calls to the control API
tray/                      @meycrucifix/tray — Python + GTK3 AppIndicator
  run.py                   launcher (vendored AppIndicator typelib)
  meycrucifix_tray/        controller, GTK window, Pi client, Twitch, shutter,
                           Lutris + Steam game detection (games.py), PoE boost (perf.py)
  scripts/render_icons.py  four state discs + the big eye
  scripts/make_chime.py    four built-in chat chimes
  assets/                  four state discs, four chimes, big eye
  install.sh               pair with the Pi, install feeds, autostart
```

## Stage app

- **Vite + React 19 + hls.js only.** No Next, no Tailwind, no CSS framework.
  Do not reintroduce them: the build is an appliance bundle (~240 KB gzip +
  ~140 KB fonts) served off loopback.
- **The MeyAvatar pieces are vendored, not imported.** `src/vendored/` holds
  the sun eye, the transcendence lockup and the countdown, trimmed from
  `@meymatrix/ui`. Never add a dependency on `@meymatrix/*`; if the kit fixes
  something, port the fix by hand.
- **Resolution-independent.** The stage is a 16:9 `container-type: size` and
  every measurement is `cqw`/`cqh`; 1280×720 and 1920×1080 render identically.
  `clamp()` floors keep type legible.
- **No global reset from a framework.** `stage.css` owns `box-sizing:
  border-box` — losing it makes the canvas overflow its own padding (this bug
  has happened; the camera ends up flush off-screen).
- Fonts are self-hosted with `font-display: block`. Ruthless Wreckin is only
  used for the pinned `GOD`; `Emperor` is Chakra Petch.
- **The HLS player is pinned to one target duration (~2 s).** `feeds.tsx` uses
  `liveSyncDuration: 2.0` / `maxBufferLength: 4` / `maxLiveSyncPlaybackRate:
  1.1`; the mic is delayed 2 s in `capture.sh` to match. Below one target
  duration (the 1 s experiment) the player underran MediaMTX's 2 s segments,
  tripped the 4 s stall watchdog and flashed the fallbacks constantly. The
  player latency and the audio delay are a pair; change both together.
- **The pinned line is operator data, not JSX.** `pinned.tsx` exports
  `DEFAULT_PIN` and splits the text on the case-insensitive token
  `$meygateway$`; each token becomes the styled MeyGateway lockup and every
  other character stays literal. The Pi sends the live text in the `pin` field
  of each stats frame. Do not hardcode a new sentence in the component.
- **The offline screen is the Transcend board, not the countdown.** When the
  push is off, the screen panel shows the `$1,000,000,000` headline, the full
  MeyGateway mandala with per-eye tags (`solid` = done, `ink` = not), and four
  day-counters (HERO since 12 Jan 2026; POWER/AWAKEN/WISDOM until 13 Oct 2027,
  12 Dec 2026, 7 Dec 2026) pinned to the corners. The board is static and
  read-only: no taps, no holds, no pages. Geometry (`emblems.ts`,
  `gateway-layout.ts`) is generated/ported from `@meymatrix/ui` — the kit is
  the spec; deliberate differences are the sun-voiced tag (`element="sun"`,
  Oswald, orange), ~2/3 tag type (`--gw-tag-unit: 150px`, kit ratios kept),
  the tightened union-box top margin, and the Celebrate wording — all copied
  from / approved against `GatewayStage`. Outer scale lives in
  `offline-gateway.css` (one height number); never touch the seat
  math to resize.
- **The offline board is live.** `server.py` holds a Supabase Realtime
  websocket (Phoenix v1, stdlib only) on `meyavatar_transcend` filtered to
  the operator, plus the 60 s REST poll as the self-heal floor. Every change
  refreshes the cache and pushes a stats frame, so the stage updates within
  seconds; a dead socket degrades to 60 s staleness, never a stuck board.
  `GET /transcend-today` stays as the stage's initial load + fallback, and
  the SSE `stats.done` field is its live path.
- `?demo=1` renders the mock content (countdown page in the stream panel, the
  colour founder still in the camera, simulated chat). `?debug=1` overlays the
  live box geometry — use it before guessing at layout bugs.
- `?media=http://host:8890` overrides the HLS base.

## Tray app

`tray/run.py` is a GTK3/AppIndicator application on the laptop. It is an
appliance controller, not a web UI.

- **It starts hidden.** The GUI opens only from the tray menu's **Settings…**
  item, never on launch. Closing the window hides it; the app stays in the
  panel. The window is `set_keep_above(True)` while open.
- **The panel icon is a state disc, not the eye.** `state.py` maps
  `offline → #ff0606`, `connecting → #f2b705`, `failing → #f2b705` (with a `!`
  badge), `live → #ff6a00`; `render_icons.py` writes the four
  `meycrucifix-disc-*` assets. The big eye remains the window icon only.
- **Tabs:**
  - **Stream** — title, category, language, tags, quick category chips, the
    game switch (Lutris + Steam), the Path of Exile boost switch, and the
    pinned-message editor with its own **Save
    pinned message** button. A save persists locally and retries to the Pi on
    the next poll if it is unreachable.
  - **Twitch** — device-code OAuth, stage chat channel, stream key
    fetch/push, and chat chime (built-in/custom sound, volume, **Test chime**).
  - **Camera** — shutter state, threshold, feed, live mean/σ sample.
  - **Wallpaper** — Transcend desktop switch, auto-pause for games, page URL,
    browser pick, return delay, **Save page** / **Restart wallpaper**. State
    also lives in the tray menu (`Wallpaper: on / off / paused` + on/off item).
  - **Connection** — Pi host, control token/port, RTSP port, host feed
    services.
- **Shutter edges always win.** Opening the shutter starts the camera feed
  and the broadcast; closing it stops both. Manual **Go live / Stop stream**
  works regardless of the shutter.
- **A live session resumes.** `intent_live` / `intent_source` persist in
  `tray.json`; if the tray or Pi restarts while a broadcast was wanted, the
  poll loop re-issues the push. The optional 45 s lease stops a runaway push.
- **The second instance is harmless.** `app.py` returns immediately for
  `get_is_remote()` / an already-started app; a second `run.py` must never
  build a controller whose shutdown would stop the stream.
- **Host feeds self-heal.** The tray's `feed-watch` thread reads the Pi's
  MediaMTX HLS `#EXT-X-MEDIA-SEQUENCE` for `screen` and `cam` every 10 s; if a
  sequence is frozen for 20 s it restarts that systemd user service (60 s
  restart limit). It skips a VLC-paused screen and a shuttered/off webcam.
  `pi.hls_port` (default 8890) is the MediaMTX HLS port.
- **Games (Lutris + Steam).** The Stream tab's switch follows the running
  game: it sets the title to `Playing <game name>` and the category to the
  matching Twitch game, then restores the title/category captured when the
  game started. Lutris detection reads the Flatpak library
  (`~/.var/app/net.lutris.Lutris/data/lutris/pga.db`) or the native
  (`~/.local/share/lutris/pga.db`), the `lutris:rungame/<slug>` launcher, the
  `lutris-wrapper` name and the game executable. Steam detection matches the
  Path of Exile game binary (`PathOfExile_x64Steam.exe`, appid 238960) under
  Proton; the live launch tree (`reaper ... AppId=238960`, the proton
  wrapper, `PathOfExileSteam.exe`) counts while the game is starting, but
  a stale launcher singleton never does. Both remember the matched
  PIDs, so a stale launcher cannot hold the game open. Twitch names
  are compared with punctuation and Roman/Arabic numerals normalized
  (`Graveyard Keeper 2` matches `Graveyard Keeper II`); if there is no exact
  match the title changes and the category is left alone. Settings live in
  `tray.json` under `games.enabled` / `games.lutris_db` /
  `games.poll_seconds`, with the transient `game_active` / `game_restore`
  snapshots.
- **Path of Exile boost (PoE only, kill mode).** While PoE is active the
  tray SIGTERMs every user-owned process outside a minimal spine (tray and
  feeds, game and launch stack, display/session, sound, input/secrets,
  portals) and SIGKILLs the survivors — terminals, multiplexers, shells,
  the agent and its helpers included. Relaunchable hogs
  (`games.poe_boost.kill`: browsers, chat, music, editors) are reopened
  when PoE quits; everything else stays closed until reopened by hand.
  There is no freezing: only a kill frees RAM. New processes spawned
  mid-boost are unaffected, so a fresh terminal always works. The snapshot
  persists at `~/.local/state/meycrucifix/poe-boost.json`; a tray killed
  mid-boost reports (never auto-relaunches) on next start. Toggle:
  `games.poe_boost.enabled`, Stream tab switch. Logic in
  `tray/meycrucifix_tray/perf.py`, tests in `tray/tests/test_perf.py`.
  While the boost is armed, expect this operator session to go silent —
  that is the demand working, not a crash.
- **Spam moderation.** A `spam` SSE event from the Pi is queued and deleted
  through Helix at most once per second; the stage never shows it. The queue
  is separate from the chime loop. A missing scope/permission is reported once
  with a reconnect prompt.
- **Chat chime.** A short sound plays on this laptop for each new chat
  message, at most one every 1.5 s; the initial SSE backlog is ignored.
  Built-ins are Soft chime, Bell, Marimba and Blip; a custom WAV/OGG/MP3/FLAC
  is allowed, with volume 0–100 and a preview button. It uses `ffplay` (or
  `pw-play`) and works while the stream is offline because the Pi's IRC bridge
  is independent of the push.
- **Twitch login** is the device-code flow, scopes
  `channel:manage:broadcast` + `channel:read:stream_key`. Tokens live in
  `~/.config/meycrucifix/tray-oauth.json` (0600) on the laptop. The Pi's
  `twitch.json` app credentials are only for Helix viewer/live polling.
- **Config:** `~/.config/meycrucifix/tray.json` (0600) holds the Pi token,
  Twitch client credentials, camera/feed settings, chat chime, `pin_text`,
  lease and intent. The tray runs as the always-on
  `meycrucifix-tray.service` user unit (`Restart=always`); the autostart entry
  `~/.config/autostart/meycrucifix-tray.desktop` is a login fallback.

## Runtime states

**Feeds** (`feeds.tsx`): a panel is live only when `readyState >= 2`, not
paused, `videoWidth > 0` and the media clock moved within 4 s. Otherwise it
shows its fallback — the countdown page for the screen, the colour founder
still for the camera — and retries every 5 s. Chromium's own broken-media icon
must never reach the TV; the video is `visibility: hidden` unless live.

**Chat header** (`chat.ts`):

| state        | dot                          | when |
| ------------ | ---------------------------- | ---- |
| `CONNECTING` | yellow `#f2b705`, fast pulse | SSE not answered yet, or the push is wanted but Twitch is not live yet |
| `LIVE CHAT`  | orange `#ff6a00`, slow pulse | Helix reports the channel live |
| `OFFLINE`    | red `#ff0606`, slow pulse    | the push is genuinely off (not merely "not live yet") |
| `FAILING`    | yellow `#f2b705`, fast pulse | pusher enabled but not OK, or 3 failed SSE connects |

The state is derived from `{live, pushing, failing}`. `pushing` is the
operator's intent (`/control/state.desired`), so a starting broadcast reads
CONNECTING, never OFFLINE. `offline` wins only when `!pushing`.

**Offline slate.** When the push is off, `LiveStage` renders
`OfflineGateway` (the Transcend board) in the stream panel and
`camera-offline.jpg` in the camera panel. When CONNECTING / LIVE / FAILING it
mounts the actual HLS feeds; each feed still has its own technical fallback
(the countdown page / founder still) if it stalls. This also unmounts the
two decoders while the stage is idle, saving Pi CPU.

The chat log is cleared on the offline → live edge; the pinned line lives
outside the log and always stays. Viewer count comes from Helix; `0` while
offline.

## Pi facts (do not re-derive these)

- **Raspberry Pi 4B rev 1.5**, Debian 13 (trixie), Chromium 148, Python 3.13,
  **no Node**, 1.6 GB RAM, 1080p TV over HDMI.
- **Capture is 1280×720@20, the stream is 960×540@20.** The stage/TV stay
  720p; `capture.sh` scales to 540p before `h264_v4l2m2m` (~3 Mbps). The host
  feeds are 15 fps, so 20 fps gives the Pi headroom for the HLS player; the old
  measurements (1080p tops out at ~21 fps, 1600×900 at ~28, 720p holds 30) are
  why the stream is 540p rather than 1080p.
- **`-pix_fmt yuv420p` is mandatory on the encoder.** Without it the V4L2
  encoder auto-negotiates a format that swaps U/V when fed x11grab's BGR0:
  the local TV is correct, the encoded stream turns orange blue. The colour-bar
  test lives in the project history; do not remove the flag.
- **The rays are gone.** They were a full-screen animated repaint behind
  mostly opaque panels; the paper + grain stay. The living MeyEye stays.
- **HDMI needs the `D` flag.** `video=HDMI-A-1:1280x720@60D` (and `-A-2`)
  forces output even when the TV doesn't assert HPD. Without it the Pi boots
  with both connectors `disconnected` and the screen is blank.
- **Headless fallback.** With no connector, `run-stage.sh` runs `xrandr --fb
  1280x720` (otherwise 320×200) and Chromium gets `--disable-gpu`.
- **Chromium always runs `--disable-gpu`.** Its ANGLE/EGL stack crash-loops on
  vc4 ("OpenGL ES 2.0 is not supportable") and takes the GPU process down every
  few seconds. Software compositing is stable. The kiosk also disables GPU
  rasterization, background networking, sync, extensions and crash reporting.
- **Never `pkill -f run-stage`** (or any pattern that appears in your own
  command line) — it kills the ssh shell mid-script. Use `pgrep -f
  "run-stag[e].sh"` (bracket trick), and keep kill and start in separate ssh
  calls. `run-stage.sh` was launched with `setsid`, so kill its process group.
- **`capture.sh` owns a PID file.** It writes `~/.cache/meycrucifix/capture.pid`
  and traps EXIT/INT/TERM to kill its ffmpeg child. The audio watchdog kills
  that PID; do not replace it with a blind `pkill -f ffmpeg`.
- `capture.sh` reads the screen size itself and restarts when it changes; do not
  hardcode 720p in two places. `STAGE_OUT_SIZE` controls the stream size.
- **Audio is best-effort:** desktop + mic → mic only → desktop only → silence.
  The `aresample=async` before `amix` is mandatory (two independent clocks
  drift). The mic and desktop audio are delayed by `STAGE_MIC_DELAY_MS` /
  `STAGE_DESK_DELAY_MS` (~2 s / 1.8 s) to match the HLS video; the webcam/mic
  pair is the priority.
- **The desktop input has `-timeout 5000000`.** A mid-stream stall on the
  laptop's screen feed must not wedge `amix`: without the timeout the RTSP read
  waits forever, the mic is stuck behind it, and video keeps flowing with a
  silent audio track. The mic can still wedge; that is what the watchdog is
  for.
- **Capture self-heals.** A long-running capture can lose its PulseAudio input
  or its MediaMTX publisher while video keeps being encoded. `audio-watchdog.sh`
  samples `streamout` every ~10 s and restarts the capture after two
  zero-packet samples **or two unreadable-path samples**, with an 18 s grace, a
  900 s window and at most 3 restarts. It defaults: `AUDIO_WATCH_INTERVAL=10`,
  `AUDIO_WATCH_SAMPLE=3`, `AUDIO_WATCH_STRIKES=2`, `AUDIO_WATCH_GRACE=18`,
  `AUDIO_WATCH_WINDOW=900`, `AUDIO_WATCH_MAX_RESTARTS=3`. Do not remove it; a
  pusher restart alone cannot rebuild a wedged capture or a dead publisher.
- **Twitch ingest is IPv4-only here.** This Pi has no IPv6 default route;
  `live.twitch.tv` publishes AAAA ahead of A. `stream_pusher.py` resolves an
  A record for every attempt. Using the bare hostname makes ffmpeg pick IPv6
  and fail with EIO after a restart (18 Nov outage).
- Budget with the 540p stream and 854×480/480×270 feeds: offline ~61 % total
  CPU / 57 °C; live ~68 % user + ~18 % system / 75–78 °C, ~12 % idle.
  Chromium ~100–160 % of one core across its processes, capture ffmpeg ~30 %,
  MediaMTX ~7–25 %, Xorg ~40 %. No throttling at 77 °C; the 80 °C soft limit
  is the headroom to watch.
- The laptop feeds are **854×480@15** (screen) and **480×270@15** (webcam).
  Raising them re-introduces the software HLS decode cost that made the video
  panels update at ~1 fps and pushed the Pi load to 11.

## Boot, deploy, rollback

`~/.config/openbox/autostart` runs `run-stage.sh` (the festival countdown line
is commented above it). `run-stage.sh` pins the mode, starts `server.py`, waits
for `/health`, then launches the kiosk, the capture and the audio watchdog.
**The Twitch pusher is owned by `server.py`**, not the launcher: a reboot comes
back offline, and the tray (or `go-live.sh`) starts it over the control API.

```sh
# from the repo
cd citadel/meycrucifix/stage && pnpm install --ignore-workspace && pnpm build
cd ../pi && SKIP_BUILD=1 ./deploy.sh    # reuse the stage build; rsync dist + runtime
ssh will@192.168.2.114 '~/meycrucifix-stage/install.sh'      # autostart + control token
cd ../host && ./install.sh              # laptop screen/webcam user services
cd ../tray && ./install.sh              # pair, autostart, host feeds
```

The stage is intentionally **outside the pnpm workspace** (`--ignore-workspace`)
— the docs workspace is unrelated and currently has its own broken dep.

**Control API.** `server.py` exposes authenticated `POST /control/push`,
`/control/key`, `/control/channel`, `/control/pin`, `/control/restart` and
`GET /control/state`. The bearer token is
`~/.config/meycrucifix/control.token` (0600, generated by `install.sh` or on
first server start). The tray reads it over SSH during pairing; it is editable
under Connection. `/health` and every `stats` SSE frame include `pin`.

**Push safety.** The desired state is in memory only, so a Pi reboot is
offline. The tray can set a 45 s lease: if the laptop's control requests stop,
the server stops the pusher (`push_note: control-lost`). `go-live.sh` starts
without a lease.

**Rollback:** uncomment `/home/will/meycrucifix-display/run-countdown.sh &` in
autostart, remove the stage line, reboot. The old pusher guard is gone; stop a
running push with `go-offline.sh`.

## Twitch

- Chat is anonymous IRC (`justinfan…`) read by `server.py`, with a spam
  filter that folds Unicode compatibility alphabets (math bold, fullwidth),
  accents, zero-width/format chars and common Cyrillic/Greek lookalikes before
  matching tokens or domains. Campaign tokens include `helleo`, `vlewer` and
  `pushfyp`; `_DOMAIN_RE` catches spaced/obfuscated domains. It is independent
  of the stream push. Reading public chat does not need OAuth.
- Spam is **also deleted from Twitch chat**: the tray calls
  `DELETE /helix/moderation/chat` with the broadcaster's user token at most
  once per second. This requires the `moderator:manage:chat_messages` scope;
  an existing token must be reauthorized once with **Reconnect**. The tray
  shows “reconnect to enable spam deletion” and notifies once if spam arrives
  before that. Missing permission never exposes the message on the stage.
- Viewer count and live state come from Helix app credentials in
  `~/.config/meycrucifix/twitch.json` (`client_id`, `client_secret`), polled
  every 10 s. Without them the channel reads offline.
- The tray does its own **user OAuth** (device code, scopes
  `channel:manage:broadcast`, `channel:read:stream_key` and
  `moderator:manage:chat_messages`) for title/category edits, the current key
  and spam deletion. Tokens are in `~/.config/meycrucifix/tray-oauth.json` on
  the laptop, not on the Pi.
- The stage channel is **`meygodemperor`** (the OAuth login). `server.py` can
  change it at runtime with `POST /control/channel {"channel": ...}`; it
  persists `TWITCH_CHANNEL` in `twitch.env`, reconnects IRC and re-points the
  Helix stats. The tray's Twitch tab has the same field.
- The IRC reader uses a 300 s socket timeout and sends its own PING on timeout.
  The old 90 s timeout tore down a healthy quiet chat every 90 seconds.
- `PATCH /helix/channels` returns **204 No Content**; the tray's Helix helper
  treats an empty body as `{}`. A JSON parse error there was the title-save
  error, not a failed save.
- The stream key lives in `~/.config/meycrucifix/twitch.env` as `TWITCH_KEY`.
  **A rotated key is rejected at the publish step** — RTMP handshakes fine,
  then Twitch closes the connection. The tray's `Fetch from Twitch` gets the
  current key; `Push to stage` writes it through the control API. That is the
  intended fix for the failure mode.
- **The stage pin is not a Twitch chat pin.** `/control/pin` edits the always-
  visible line in the stage's chat rail; it is not the moderator pin in
  Twitch's chat UI. Keep them separate unless a Twitch pin API is explicitly
  added and verified.
- **Categories must not be empty.** The Stream tab has quick picks
  (Software and Game Development `1469308723`, Just Chatting `509658`,
  Science & Technology `509670`, Games + Demos `66082`, Art `509660`,
  Music `26936`) plus Helix search. Software and Game Development is the
  primary category for this setup. The tray owns title/category/language/tags;
  with no game running it shows whatever is saved on Twitch.
- **Game auto-switch (Lutris + Steam).** While a game is running, the title becomes
  `Playing <game name>` and the category becomes the exact Twitch game after
  normalization (Roman/Arabic: `Graveyard Keeper 2` matches
  `Graveyard Keeper II`, id `2106755390`). The pre-game title/category is
  snapshotted and restored when the matched game PIDs exit. If no exact
  category exists, the title still changes and the category is left alone.
  The same game signal drives the Transcend wallpaper when `wallpaper.enabled`
  + `wallpaper.auto_pause` are on: the tray drops Hidamari's player through
  its own `quit_player` (zero GPU, warm server — the advertised `null` server
  method does not exist upstream) and reloads the page after the grace in
  `wallpaper.grace_seconds` (default 11 s). The player is a WebKit view the
  tray owns outright (`tray/meycrucifix_tray/meywallpaper_player.py`, DESKTOP
  type hint) with cookies on disk under `~/.config/meywallpaper`, so killing
  it never logs out: game pauses resume logged in, and only a reboot or an
  expired cookie asks again. Replaces an earlier Hidamari D-Bus backend,
  whose sandboxed WebKit kept cookies in memory. The page re-attaches
  `?wallpaper=1` whenever the view lands back on bare `/transcend`, so seat
  detours never lose the taskbar spacing. A manual wallpaper off kills the
  player entirely; quitting the tray never kills it. Backend in
  `tray/meycrucifix_tray/wallpaper.py` (plain process supervision). While up,
  the tray parks whichever desktop-icon extensions are enabled (ding and
  kin — their fullscreen window eats every click meant for the page) and
  restores exactly those on manual off; game pauses leave them parked and a
  tray shutdown always restores them, so a dead tray never strands hidden
  icons.
- `stream_pusher.py` copies the video (`-c:v copy`) and re-encodes the audio to
  AAC 160k/48k stereo, so a Twitch hiccup cannot stop the capture or the kiosk.
  Health lands in `~/.cache/meycrucifix/stream-health.json`; the chat rail's
  `FAILING` state reads it (stale > 30 s = pusher off, not failing).
  `server.py` supervises the process and writes `enabled:false` on stop. The
  pusher resolves `live.twitch.tv` to an IPv4 A record per attempt; see the
  Pi facts.
- Pusher notes are diagnostic: `no-audio` means its 1 s audio decode of
  `streamout` failed (check the watchdog/capture first), `stalled` means no
  mux progress for 15 s, `ended` means the attempt exited, `control-lost` means
  the lease expired, `stopped`/`no-key` are intentional. Reconnects back off
  from 2 s to a 10 s cap, so a capture restart heals the push quickly.
- VOD retention depends on account tier: a standard account (this one,
  `broadcaster_type` empty) keeps past broadcasts for **7 days**; Affiliate 14,
  Partner/Prime/Turbo 60. Highlights and uploads share a **100-hour** cap and
  do not expire; clips do not count. The "Store past broadcasts" toggle is
  web-only and not exposed by Helix. Download or export a VOD before its window
  closes if it must be kept.
- `~/.config/meycrucifix/twitch.json` may also contain an old `access_token` /
  `refresh_token`; the tray ignores it and starts a fresh device flow.

## Common tasks

- **Change the festival date:** `stage/src/festival.ts` (`start`, `day`) — keep
  in step with `meyavatar/src/lib/festival.ts`.
- **Restyle the slate:** `stage/src/stage.css`. Keep the `.mey-stream-*` class
  names; the debug overlay and the docs reference them.
- **Change the stream size/bitrate:** `STAGE_FORCE_SIZE`, `STAGE_FPS`
  (default 20), `STAGE_BITRATE` env for `capture.sh`; the kiosk mode lives in
  `run-stage.sh` and `cmdline.txt`. Use `STAGE_FPS=15` if the Pi runs hot.
- **Add a chat state or field:** `pi/server.py` stats payload → `src/chat.ts`
  union → `StreamChat` label map. All three, or the UI lies.
- **Resize the offline board:** `stage/src/offline-gateway.css` `.gw-board`
  height (one number). Never touch `vendored/gateway/` seat math to resize.
- **Refresh vendored gateway geometry:** `python3
  /mey/abyss/opencode/gen-gateway-emblems.py` (reads `@meymatrix/ui`
  emblems + accents, writes `stage/src/vendored/gateway/emblems.ts`).
- **Change the pinned line:** edit it in the tray's **Stream** tab (or
  `POST /control/pin`). `$meygateway$` renders as the styled MeyGateway mark;
  the text is persisted in `~/.config/meycrucifix/pin.txt` on the Pi and sent
  to the stage in every stats frame. The default exists in three places —
  `stage/src/pinned.tsx`, `pi/server.py` and
  `tray/meycrucifix_tray/config.py` — keep them in step.
- **Change the chat chime:** Twitch tab → Chat notifications; choose a
  built-in or custom file, set volume, use Test chime. Regenerate the built-ins
  with `tray/scripts/make_chime.py`.
- **Change game detection:** the Stream tab switch, or `games.enabled`
  in `tray.json`. Set `games.lutris_db` only for a non-standard library; the
  Flatpak and native paths are auto-detected; Steam PoE needs no library.
  Detection is process-based in `tray/meycrucifix_tray/games.py`; the
  title/category snapshot is `game_restore` and the live match is
  `game_active`. The PoE boost is `games.poe_boost.*` (`enabled`, `notify`,
  `kill`, `keep`) with logic in `tray/meycrucifix_tray/perf.py`.
  A launch tree that never produces a game process reports
  `verified=False` and is forced to leave after 33 min (its PIDs ignored
  for 66 min), so a hung launcher cannot pin the title, the boost or the
  wallpaper pause.
- **Change the wallpaper:** the Wallpaper tab, or `wallpaper.*` in `tray.json`
  (`enabled`, `auto_pause`, `url`, `grace_seconds`). Hidamari
  (`io.github.jeffshee.Hidamari` Flatpak) renders the page as a DESKTOP-layer
  window; the poll loop (`Controller._poll_wallpaper`) owns it over D-Bus
  (`webpage` / player `quit_player` / `quit` in
  `tray/meycrucifix_tray/wallpaper.py`). Critical Hidamari quirk: the player
  loads its URL from `~/.var/app/io.github.jeffshee.Hidamari/config/hidamari/config.json`
  on spawn — the `webpage()` D-Bus argument alone shows a stale page — so
  every `start()` seeds that file first. A failed launch retries after 33 s.
  There is intentionally no browser picker: Hidamari renders with its own
  WebKit view. The page itself reserves a 66px taskbar strip in
  `?wallpaper=1` mode (`GatewayStage`) and is otherwise the plain site:
  session login, taps navigate, holds toggle. (A `mey_wallpaper_tokens` key
  experiment was built and reverted — migrations 03–06 — because the plain
  site was wanted; the sandbox WebKit keeps cookies in memory, so each
  player restart ends the session and the login is repeated.)
- **Add a spam rule:** `pi/server.py` `_SPAM_TOKENS` / `_DOMAIN_RE`; add a
  case to `pi/tests/test_spam.py` using the raw message (including the exact
  Unicode form the bot used). The filter NFKD-flattens before matching, so
  math-bold/fullwidth text is seen as ASCII.
- **Change the status colours:** `stage/src/stage.css` `--status-*` and
  `tray/meycrucifix_tray/state.py` `COLORS`/`ICONS`. They must match; the tray
  icons are rendered from `tray/assets/meycrucifix-disc-*.png` by
  `tray/scripts/render_icons.py`. Offline is `#ff0606`, connecting/failing
  `#f2b705`, live `#ff6a00`.
- **Start/stop the push:** the tray menu, or from the Pi:
  `go-live.sh` / `go-offline.sh`, or
  `curl -X POST /control/push -H 'Authorization: Bearer …' -d '{"on":true}'`.
- **Change the shutter threshold/interval:** Camera tab, or
  `~/.config/meycrucifix/tray.json` → `camera.threshold` / `camera.probe_interval`.
  A closed shutter is mean luma near 0; a normal sample is ~100 on this laptop.
- **Restart the host feeds:** `systemctl --user restart
  meycrucifix-screen.service meycrucifix-webcam.service` (or the tray's
  Connection tab). `screen.sh` drops the feed while VLC is running (privacy);
  the stage holds the last frame and then falls back.
- **Restart the stage cleanly:** `pi/restart-stage.sh` (stop, verify clean,
  start, health-check; `--shot` also grabs `/tmp/stage-restart.png`). It runs
  the stop and the start in separate ssh calls — never combine them, and never
  `pkill -f run-stage`. Run it as a **background opencode process** (shell
  `background: true`): it takes ~45 s of mostly-silence polling and must not
  be interrupted — cancelling mid-flight orphans the start snippet and can
  leave a stale unsupervised capture behind. Manual form: find the main
  `run-stage.sh` with `pgrep -f "run-stag[e].sh"`, `kill -TERM` that PID, wait
  for its cleanup, then in a *separate* ssh call start `./run-stage.sh` with
  `DISPLAY=:0` and `setsid`. Let the cleanup handle `ffmpeg`/`chromium`; do not
  run a separate `pkill` for them.
- **Reset the capture audio:** restart the capture PID in
  `~/.cache/meycrucifix/capture.pid`; the supervisor brings it back. If it
  recurs, inspect the watchdog log before touching the pusher.

## Verification

```sh
cd stage && pnpm typecheck                       # tsc --noEmit
cd ../pi && bash -n *.sh                         # includes audio-watchdog.sh
python3 -m py_compile server.py stream_pusher.py
PYTHONPATH=. python3 -m unittest discover -s tests -v
cd ../tray && PYTHONPATH=. python3 -m unittest discover -s tests -v

# On the Pi:
curl -s http://127.0.0.1:8900/health             # live/pushing/failing/pin
curl -s http://127.0.0.1:8900/transcend-today    # {"day","done":[]} — empty = all ink
T=$(cat ~/.config/meycrucifix/control.token)
curl -s -H "Authorization: Bearer $T" http://127.0.0.1:8900/control/state
ffprobe -rtsp_transport tcp rtsp://127.0.0.1:8556/streamout    # h264 960×540@20 + aac
# audio is flowing (expect ~141 packets for a 3 s window):
ffprobe -v error -rtsp_transport tcp -select_streams a:0 \
  -show_entries packet=pts_time -of csv=p=0 -read_intervals "%+3" \
  rtsp://127.0.0.1:8556/streamout | wc -l
# video is flowing (expect ~60 packets for a 3 s window at 20 fps):
ffprobe -v error -rtsp_transport tcp -select_streams v:0 \
  -show_entries packet=pts_time -of csv=p=0 -read_intervals "%+3" \
  rtsp://127.0.0.1:8556/streamout | wc -l
```

Deploy only when needed: build the stage with `pnpm build`, then
`SKIP_BUILD=1 ./deploy.sh` from `pi/`. Do not run the full workspace build.

Tray GUI check: the tray starts **hidden** and the panel is a state disc, not
the eye; open it from **Settings…**. Do not drive the user's pointer with
`xdotool` or synthesize clicks on their display. Verify layout with an
offscreen GTK render or ask the user to open the window. No Playwright here and
none should be added.

## Non-goals

- Not a public website, not deployed, no SSR.
- No dependency on `@meymatrix/*` or `@meygod/*`.
- No compositor, no drawtext overlay, no second encode: the capture is a screen
  recording of the kiosk.
- Don't change `stage/` to fit the docs workspace; this package builds alone.

## Naming

The `Mey` prefix is law (see `/mey/AGENTS.md`): **MeyCrucifix**, **MeyAvatar**,
**MeyEye**, **MeyGateway**, never the bare nouns. Lowercase identifiers
(`meycrucifix-stage`, `mey-stream-*`, `$meygateway$`) are fine.
