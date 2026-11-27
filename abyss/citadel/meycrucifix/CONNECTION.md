# CONNECTION.md — webcam + mic for meycrucifix (handoff)

Date: 2026-10-12. Screen feed NOT included yet (next session).

## Laptop webcam (current, since 2026-10-18)
The external action camera below is **retired**. The webcam is now the
**laptop's integrated camera** (`/dev/video0`, IMC Networks `13d3:56ff`),
captured and encoded on the laptop, then pushed to the Pi to be composited as
the picture-in-picture and into the Twitch stream.

- Sender: `proto/webcam.sh` (unit `meycrucifix-webcam.service`, always-on).
  MJPG 960x540@30 → `-r 15` → `h264_nvenc -preset p4 -tune ll` ~2.5 Mbps,
  video only (`-an`) → `rtsp://tvpi.local:8556/cam` (RTSP TCP).
- The Pi's `cam` path is a **publisher** (`~/camrelay/mediamtx.yml`); the Pi
  never touches the camera, so a camera outage just drops the PiP.
- The webcam is deliberately always live — no VLC privacy pause (unlike the
  screen feed). Stop the unit to drop it.
- Only one process may hold `/dev/video0` at a time.
- Watch: `./watch.sh cam`.

## Action camera (AB-F001, "EdimaxCam") — RETIRED
Superseded by the laptop webcam above; kept for reference. The Pi's WiFi
(`CameraCam`) and `cam-watchdog.service` are only needed if it ever returns.

- Model: Aerbes AB-F001 action cam (NOT an Edimax IP cam — browser UI does not exist).
- Camera AP: SSID `EdimaxCam_9fd7c086b97c`, password `12345678`.
- Camera IP (when joined): `192.168.59.1`. Client gets `192.168.59.2/24`, gateway `.1`.
- Live stream (no SD needed, sensor direct): `rtsp://192.168.59.1:7070/webcam`
  - `DESCRIBE /webcam` → 200 OK, `m=video RTP/AVP 26` (MJPEG 640x480) + `m=audio RTP/AVP 97` (L16/16000).
  - Other RTSP paths (`/live`, `/track0`, …) → 404. Port 554 closed. Port 80 → `URL is err` stub. Port 5000 = custom binary, ignore.
- Camera quirks: WiFi times out fast (re-press Up/WiFi until SSID shows); USB menu is only `memory/charging` (no UVC webcam mode — USB is card-reader only, shows as `Buildwin Media-Player`); set Auto Power Off = Off, 1080p30, anti-flicker 50Hz; power from wall 5V1A while streaming (PC USB kills WiFi).

## Relay (meycrucifixpi, so the PC never switches WiFi)
- Pi SSH: `will@tvpi.local` (wlan0 on Edimax-5, `192.168.2.181/24` via DHCP,
  default route via wlan0 → all traffic on WiFi; eth0 `Wired connection 1`
  is `autoconnect no` so the cable can be repurposed — the Pi stays on WiFi
  across reboots. `ssh meycrucifixpi` works via mDNS + the new key).
- Pi WiFi joins camera: NM profile `CameraCam` (SSID above, psk `12345678`, `ipv4.never-default yes`, metric 2000, `autoconnect yes` priority 100).
- Watchdog: `/usr/local/bin/cam-watchdog.sh` + `cam-watchdog.service` (enabled) — every 5s, if `wlan0` isn't on `CameraCam` with `192.168.59.x`, runs `nmcli con up CameraCam`.
- Relay: docker `camrelay` (`bluenviron/mediamtx:latest`), config `~/camrelay/mediamtx.yml`:
  ```yaml
  paths:
    cam:
      source: publisher    # was rtsp://192.168.59.1:7070/webcam (now the laptop pushes)
  ```
  Published ports: `8556:8554` (RTSP), `8890:8888` (HLS — MJPEG source, may not produce HLS; use RTSP).
- Do NOT touch the native `/opt/meystream` mediamtx (ports 8554/8888/8889 live TV stack).

## Watch on the PC (stays on Edimax-5)
```
ffplay -an -framedrop -rtsp_transport tcp rtsp://tvpi.local:8556/cam
```
- `-an` = video only (audio track wedges ffplay; user wants no audio).
- `404 Not Found` from relay = camera WiFi down/asleep → wake cam, Pi re-joins via watchdog, retry.
- Freeze after seconds = weak link; camera near Pi helps (was signal 90–100 with RTP loss).

## Microphone (USB on meycrucifixpi)
- Device: `JMTek ME6S`, USB `0c76:9688`.
- ALSA: card 3 → `arecord -l` = `card 3: ME6S [ME6S], device 0`.
- PulseAudio: source `alsa_input.usb-ME6S_c1_ME6S-00.mono-fallback` (s16le 1ch 48000Hz).
- Quick test on Pi: `arecord -D hw:3,0 -f S16_LE -r 48000 -c 1 -d 5 /tmp/mictest.wav && aplay /tmp/mictest.wav`
