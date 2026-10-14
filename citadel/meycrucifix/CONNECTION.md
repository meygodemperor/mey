# CONNECTION.md — webcam + mic for meycrucifix (handoff)

Date: 2026-10-12. Screen feed NOT included yet (next session).

## Action camera (AB-F001, "EdimaxCam")
- Model: Aerbes AB-F001 action cam (NOT an Edimax IP cam — browser UI does not exist).
- Camera AP: SSID `EdimaxCam_9fd7c086b97c`, password `12345678`.
- Camera IP (when joined): `192.168.59.1`. Client gets `192.168.59.2/24`, gateway `.1`.
- Live stream (no SD needed, sensor direct): `rtsp://192.168.59.1:7070/webcam`
  - `DESCRIBE /webcam` → 200 OK, `m=video RTP/AVP 26` (MJPEG 640x480) + `m=audio RTP/AVP 97` (L16/16000).
  - Other RTSP paths (`/live`, `/track0`, …) → 404. Port 554 closed. Port 80 → `URL is err` stub. Port 5000 = custom binary, ignore.
- Camera quirks: WiFi times out fast (re-press Up/WiFi until SSID shows); USB menu is only `memory/charging` (no UVC webcam mode — USB is card-reader only, shows as `Buildwin Media-Player`); set Auto Power Off = Off, 1080p30, anti-flicker 50Hz; power from wall 5V1A while streaming (PC USB kills WiFi).

## Relay (tvpi, so the PC never switches WiFi)
- Pi SSH: `will@192.168.2.114` (eth0, `192.168.2.114/24`, default route metric 100 → internet/SSH stays on cable).
- Pi WiFi joins camera: NM profile `CameraCam` (SSID above, psk `12345678`, `ipv4.never-default yes`, metric 2000, `autoconnect yes` priority 100).
- Watchdog: `/usr/local/bin/cam-watchdog.sh` + `cam-watchdog.service` (enabled) — every 5s, if `wlan0` isn't on `CameraCam` with `192.168.59.x`, runs `nmcli con up CameraCam`.
- Relay: docker `camrelay` (`bluenviron/mediamtx:latest`), config `~/camrelay/mediamtx.yml`:
  ```yaml
  paths:
    cam:
      source: rtsp://192.168.59.1:7070/webcam
      sourceProtocol: udp
  ```
  Published ports: `8556:8554` (RTSP), `8890:8888` (HLS — MJPEG source, may not produce HLS; use RTSP).
- Do NOT touch the native `/opt/meystream` mediamtx (ports 8554/8888/8889 live TV stack).

## Watch on the PC (stays on Edimax-5)
```
ffplay -an -framedrop -rtsp_transport tcp rtsp://192.168.2.114:8556/cam
```
- `-an` = video only (audio track wedges ffplay; user wants no audio).
- `404 Not Found` from relay = camera WiFi down/asleep → wake cam, Pi re-joins via watchdog, retry.
- Freeze after seconds = weak link; camera near Pi helps (was signal 90–100 with RTP loss).

## Microphone (USB on tvpi)
- Device: `JMTek ME6S`, USB `0c76:9688`.
- ALSA: card 3 → `arecord -l` = `card 3: ME6S [ME6S], device 0`.
- PulseAudio: source `alsa_input.usb-ME6S_c1_ME6S-00.mono-fallback` (s16le 1ch 48000Hz).
- Quick test on Pi: `arecord -D hw:3,0 -f S16_LE -r 48000 -c 1 -d 5 /tmp/mictest.wav && aplay /tmp/mictest.wav`
