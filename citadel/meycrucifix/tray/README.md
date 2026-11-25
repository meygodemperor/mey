# MeyCrucifix tray

The stream control app for the MeyCrucifix stage. It runs on the laptop that
publishes the screen and webcam, watches the webcam shutter, and controls the
Pi's Twitch push.

```
tray icon (red / yellow / orange)
  ├─ Go live / Stop stream
  ├─ Camera: open / shuttered
  ├─ Wallpaper: on / off / paused
  ├─ Turn wallpaper on/off
  ├─ Settings…
  └─ Open stage preview

settings window (always on top while open)
  Stream      title, category, language, tags, Lutris games, pinned message
  Wallpaper   Transcend desktop, Lutris auto-pause, browser, return delay
  Twitch      device-code login, stream key, chat chime
  Camera      shutter state, threshold, feed
  Connection  Pi host, control token, host feed services
```

The window is **always on top** while open and hides on close; the GUI opens
only from the tray menu's **Settings…** item, never on app launch.

## Pinned message

The **Stream** tab's **Pinned message** box edits the line that always sits at
the top of the stage chat. Save pushes it to the Pi (`POST /control/pin`) and
the stage updates live over SSE. Use `$meygateway$` in the text where the
styled MeyGateway lockup should appear; everything else is shown literally.
The Pi keeps the last saved text in `~/.config/meycrucifix/pin.txt`.

## Lutris games

The **Stream** tab's **Follow the running Lutris game** switch keeps the Twitch
title and category in step with the game. While a game is running:

- the title becomes **Playing <game name>**;
- the category becomes the matching Twitch game, with punctuation and
  Roman/Arabic numerals normalized (`Graveyard Keeper 2` matches
  `Graveyard Keeper II`);
- if Twitch has no exact category, the title still changes and the category is
  left unchanged, with a notification.

When the game closes, the title and category captured at launch are restored.
The snapshot lives in `tray.json` (`game_restore`) and survives a tray or Pi
restart (`game_active`). Detection reads the Lutris Flatpak library
(`~/.var/app/net.lutris.Lutris/data/lutris/pga.db`) or the native
`~/.local/share/lutris/pga.db`, plus the launcher/wrapper/game processes. A
stale Lutris launcher is ignored; the matched PIDs decide when the game is
really over.

## Wallpaper

The **Wallpaper** tab turns `meyavatar.meyempire.com/transcend` into the
desktop, rendered by a tiny player the tray owns
(`meycrucifix_tray/meywallpaper_player.py`): a WebKit view in a real desktop
layer window (DESKTOP type hint), so the taskbar, top bar and icons always
stay above it. The page reserves a 66px strip for the taskbar itself
(`?wallpaper=1` mode in MeyAvatar's gateway stage), so no seat hides
under the panel — the porcelain background shows through as the white
margin. This is the plain site, nothing else: taps open seat pages, holds
toggle in place, exactly like the normal page. A **Desktop spacing** switch
adds or removes the `?wallpaper=1` flag and reloads the page.

Log in once in the wallpaper and it stays: cookies live on disk under
`~/.config/meywallpaper`, so killing the player never logs out. Only a
reboot or an expired cookie asks again — game pauses never do.

While the wallpaper is up, the tray parks the desktop-icons extension
(`gtk4-ding`), whose fullscreen window would otherwise eat every click —
icons return when the wallpaper is turned off. Taps open seat pages and
holds toggle in place, exactly like the normal page.

The player re-attaches `?wallpaper=1` whenever the view lands back on bare
`/transcend`, so seat detours never lose the taskbar spacing. While a Lutris
game runs (and **Pause for Lutris games** is on), the player process is
killed outright — zero GPU/CPU while gaming — and the static GNOME
background shows through. Quitting the game relaunches it after the return
delay (default 11 s), logged in as before. Turning the wallpaper off quits
the player entirely. The tray menu mirrors the state (`Wallpaper: on / off /
paused`) with a **Turn wallpaper on/off** item; quitting the tray leaves the
wallpaper where it is.

## What it controls

- **The Twitch push.** `pi/server.py` owns `stream_pusher.py`; the tray asks it
  to start/stop over an authenticated HTTP control API. The stage itself keeps
  running either way.
- **The camera feed.** The webcam is published from this laptop. Opening the
  shutter starts the camera feed and the broadcast; closing it stops both.
  Manual **Go live / Stop stream** works regardless of the shutter, but a
  shutter edge always wins.
- **The stage channel.** The Pi's IRC chat, live state and viewer count follow
  the channel in the Twitch tab ("Stage chat channel"). It is `meygodemperor`
  on this setup; `POST /control/channel` reconnects IRC without restarting the
  kiosk.
- **The screen feed.** Always on while the services are running. The tray only
  ensures it is active; it does not stop it on a manual Stop.
- **Feed watchdog.** The tray reads the Pi's MediaMTX HLS
  `#EXT-X-MEDIA-SEQUENCE` for `screen` and `cam` every 10 s. If a sequence has
  not advanced for 20 s, it restarts that systemd user service (60 s restart
  limit). It skips a VLC-paused screen and a shuttered/off webcam. The HLS
  port is `pi.hls_port` (default 8890).

The screen publisher sends **854×480@15**; the webcam sends **480×270@15**.
Both are sized for the Pi's software HLS decode; larger feeds caused the
screen/webcam panels to stall and the Pi to hit load 11 / 77 °C.

The screen and webcam publishers are systemd user services in `../host/`:

```sh
systemctl --user status meycrucifix-screen.service meycrucifix-webcam.service
```

## Status colours

Shared with the stage (`stage.css --status-*`):

| state | colour | meaning |
| --- | --- | --- |
| Offline | red `#ff0606` | the push is genuinely off (or the Pi is unreachable) |
| Connecting | yellow `#f2b705` | a broadcast was requested, Twitch is not live yet |
| Live | orange `#ff6a00` | Helix confirms the channel is live |
| Failing | yellow `#f2b705` + `!` | requested but the pusher is unhealthy |

The stage shows the Transcend board and the founder still while offline, and the
real screen/webcam feeds while connecting or live.

## Chat chime

The Twitch tab's **Chat notifications** section plays a short sound on this
laptop for each new chat message (at most one every 1.5 s; the initial SSE
backlog is ignored). Choose **Soft chime**, **Bell**, **Marimba**, **Blip**, or
a **Custom** WAV/OGG/MP3/FLAC file, set the volume, and use **Test chime** to
preview. It works while the stream is offline too, because the Pi's IRC bridge
is independent of the push.

## Spam deletion

The Pi hides spam from the stage as before. It now also sends the message ID to
the tray, which deletes the line from Twitch via `DELETE /helix/moderation/chat`
(at most one delete per second). The stage never sees the message.

This needs the **`moderator:manage:chat_messages`** scope. Existing logins must
be reauthorized once with **Reconnect**; the Twitch tab shows
“reconnect to enable spam deletion” and the tray notifies once if spam arrives
before that.

## Twitch login

Click **Connect Twitch**. The tray uses the OAuth **device code** flow (the
flow Twitch recommends for desktop apps): it shows an eight-character code,
opens `twitch.tv/activate`, and waits. Scopes:

- `channel:manage:broadcast` — title, category, language, tags
- `channel:read:stream_key` — fetch the current key instead of pasting it
- `moderator:manage:chat_messages` — delete spam messages from chat

The access and refresh tokens live in `~/.config/meycrucifix/tray-oauth.json`
(0600). Refresh tokens rotate on every refresh; the tray saves the new pair.
Reading public chat needs no login — the Pi's IRC bridge keeps doing that
anonymously.

**Stream key.** `Fetch from Twitch` gets the key and holds it in memory;
`Push to stage` writes it to `~/.config/meycrucifix/twitch.env` on the Pi over
the control API. Pasting a key by hand works too. This is the fix for a rotated
key: RTMP handshakes but Twitch closes the publish when the key is stale.

## Shutter detection

The watcher fuses two signals:

1. **Device presence.** If closing the shutter disconnects the camera, that is
   immediate and wins.
2. **Brightness.** A 32x32 grey frame; mean luma below the threshold for two
   consecutive samples is "closed", above threshold + 10 for two samples is
   "open". While the webcam service is publishing, the frame comes from the
   Pi's RTSP `/cam` relay; while it is stopped, the tray probes `/dev/video0`
   directly.

The threshold is adjustable on the Camera tab; the current mean/stddev is shown
under it. A closed shutter on this laptop reads near zero against a normal
sample around 100.

The camera feed is stopped while shuttered, so the privacy LED goes off and the
stage falls back to the founder still. If the LED blinks while closed, raise
`camera.probe_interval` in `tray.json` (default 2 s).

## Install / run

```sh
cd citadel/meycrucifix/tray
./install.sh              # pairs with the Pi, installs host feeds, tray service, autostart
python3 run.py            # starts in the panel; use the tray menu's Settings… for the GUI
```

`install.sh` imports the Pi's control token and Twitch app credentials over SSH
(`PI_SSH=user@host` overrides), links the host feed units, enables the
always-on `meycrucifix-tray.service` user unit (`Restart=always`, so a crash
or kill is followed by a fresh start), and writes
`~/.config/autostart/meycrucifix-tray.desktop` as a login fallback. The app
starts hidden at login and on every launch; the GUI opens only from the tray
menu's **Settings…** item. `Restart=always` covers crashes; the `--hidden`
flag does not exist (Gtk rejects unknown options) — the app always starts
hidden by design, so never add it back to the unit or the desktop entry.

No build step and no pip packages: Python 3 + PyGObject/GTK3. The Ayatana
AppIndicator GI typelib is vendored in `vendor/girepository-1.0` because the
Zorin image ships `libayatana-appindicator3` but not its typelib package. If
the icon does not appear in another desktop, install
`gir1.2-ayatanaappindicator3-0.1` and remove the vendored path.

## Config

```
~/.config/meycrucifix/tray.json        0600  Pi host/token, HLS port, client id, camera, chat chime, pin_text, games, wallpaper, lease, intent
~/.config/meycrucifix/tray-oauth.json  0600  Twitch tokens
~/.local/state/meycrucifix/tray.log          (systemd/app stderr when launched by hand)
```

The **lease** (default on) stops the broadcast if the tray disappears for 45 s.
The Pi polls `last_seen` on every control request; the tray polls every 2 s.
CLI `go-live.sh` starts without the lease.

## Verify

```sh
cd citadel/meycrucifix/tray
PYTHONPATH=. python3 -m unittest discover -s tests -v
python3 -m py_compile run.py meycrucifix_tray/*.py
```

On the Pi:

```sh
curl -s http://127.0.0.1:8900/health
T=$(cat ~/.config/meycrucifix/control.token)
curl -s -H "Authorization: Bearer $T" http://127.0.0.1:8900/control/state
```
