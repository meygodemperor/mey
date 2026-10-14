# MeyStream Manifesto — the 24/7 live compositor

**MeyStream** turns a ceiling-mounted TV into a 24/7 live channel: the laptop
encodes screen + camera, a Raspberry Pi routes the feeds, a VPS edge serves
the public, Twitch takes the simulcast, and a MeyGod-brand React stage
composes it all like OBS on steroids. When the laptop is on, the world sees
the studio. When it is off, the world sees the countdown. Fully automatic.

> Status: **base for the next evolution, not a finished product.** What is
> proven live is marked PROVEN. Everything else is scaffold, stub, or a
> documented finding. Read the whole file before touching anything.

## The finished shape

```
LAPTOP (encode once, NVENC H264+AAC)      PI 4B (route, ~zero CPU)            VPS (public edge)
headless OBS: program + raw cam ──WHIP──▶ MediaMTX live/cam ──WHIP fwd──▶ MediaMTX edge ──WHEP──▶ public (sub-second)
                                                                  └─ LL-HLS ──▶ public fallback
                                              │                   └─ RTMP fwd ──▶ Twitch
                                              ├─ WHEP ──▶ TV stage (LAN, raw <video> compositing)
                                              └─ fallback ffmpeg loop ──▶ Twitch (laptop away)
Vercel stage (UI + signaling only, free-tier safe — video bytes never touch it)
Supabase (presence + stream_state bus) · Pi manager (handoff, midnight rollover SAST, Helix titles)
```

- One Twitch key, owned by the Pi chain. Laptop on → live everywhere.
  Laptop off → countdown/fallback everywhere. Midnight SAST restart splits
  per-day VODs and rolls `LxDy` per Crucify canon.
- Stream details follow the Crucify title law
  (`topic | project | L{labor}D{day}[#{session}] | 12 Labors of GodEmperor`,
  labor/day from 2026-07-01) editable live from a gated `/admin` page.
- Stage playback tiers: LAN-WHEP → edge-WHEP → edge-HLS → Twitch embed →
  fallback. MeyGod brand, `Mey*` components only.

## Current state (2026-10-10)

### PROVEN live right now
- **TV (tvpi, 192.168.2.181)**: ceiling-mounted, OS-rotated 180° (xrandr
  inverted + LightDM display-setup + openbox autostart — all three layers),
  Chromium kiosk showing `https://meystream-stage.vercel.app` fallback stage
  (countdown + title card, verified by screenshot).
- **Pi MediaMTX v1.21.2** (systemd `meystream-mediamtx`, `/opt/meystream`,
  authed users, loopback API): RTSP + RTMP ingest proven, WHEP playback
  proven with real decoded frames in headless Chromium.
- **Laptop screen publishing**: ffmpeg x11grab `:1` 1080p15 → RTMP → Pi
  `live` path (ready:true). **Laptop cam publishing**: ffmpeg v4l2 MJPEG
  720p30 → RTMP → Pi `cam` path (ready:true). Both WHEP-playable
  (1920x1080 + 1280x720). Processes run under nohup on the laptop; they die
  with the session — no supervision yet.
- **Pi manager** (systemd `meystream-manager`, stdlib-only python):
  `/heartbeat` → `go_live` greeting works, `/status` flips
  `live:true/source:laptop` against a real publisher, fallback lifecycle
  unit-tested (11 tests green). Supabase/twitch keys unset → presence and
  fallback stay dark.
- **Stage app** (`@meystream/stage`, Next 16 + React 19, MeyShell meygod):
  typechecks, renders fallback with zero errors, admin gate shows the
  sign-in wall to anonymous visitors. Deployed production:
  `https://meystream-stage.vercel.app` (project `meystream-stage`,
  rootDir `meystream/stage`).
- **Backend package** (`meystream` python): Crucify title engine ported with
  differential parity tests against `start-stream`, wire protocol defined.
- **Supabase migration** written (`supabase/migrations/20261010000000_*`):
  `meystream_state` singleton + `meystream_overrides` + `meystream_admins`,
  public-read/fail-closed RLS, Realtime publication. **NOT APPLIED** — apply
  in the dashboard SQL editor, then regen core DB types.

### Scaffold / stub (not real yet)
- `MeyStreamPlayer` dual-feed + kiosk query hatch (`?live=1&lan=&cam=`)
  is **half-applied**: cam PiP logic is in, but the `.meystream-pip` CSS was
  rejected at write time and `page.tsx` has no searchParams override yet. The
  TV does **not** show the screen/cam feeds today — only the fallback stage.
- `install-client.sh` (laptop) and `install-server.sh vps` are stubs.
- Fallback ffmpeg loop, Helix title updater, midnight timer, VPS edge,
  heartbeat daemon, autostart units, RUNBOOK: all still TODO (17-item list
  lived in the build session; re-derive from this file).

### Findings that will save the next evolution weeks
- MediaMTX auth per protocol: RTSP = userinfo, RTMP = `?user=&pass=`,
  **WHEP/WHIP = HTTP Basic only** (query and Bearer both 401 — verified).
  The browser player must send Basic; playback creds are public-embed scope
  by design, publish/API tokens never leave servers.
- Twitch ingest needs H264+AAC — the laptop must encode AAC (not Opus) so
  the Pi/VPS can remux without transcoding.
- Headless OBS 32.2 runs and takes websocket config (scenes, xshm screen,
  v4l2 cam all created), but **no stream output exists headless** — start
  requests silently do nothing. x11grab+ffmpeg won the day for screen
  capture (X11 session, no portal needed). Revisit OBS for composed
  program-out or stay with ffmpeg.
- Only one v4l2 capture node exists (`/dev/video0` + metadata `/dev/video1`).
- Vercel Hobby cannot relay video (100GB cap, no persistent connections):
  UI + signaling only. Public sub-second needs the VPS (UDP-capable);
  Cloudflare-proxied tunnels cannot carry WebRTC media — VPS DNS must stay
  gray-cloud.
- `pkill -f <pattern>` over ssh matches the ssh shell itself and kills your
  own session. Use `pkill -x <name>` or pgrep+kill. Never pkill on the dev
  machine per citadel law.
- `install-server.sh` must `restart` (not `enable --now`) or new code never
  loads. Empty env values override python defaults — treat empty as unset.

## Secrets — ROTATE THESE
- The Pi `/opt/meystream/etc/env` holds all MediaMTX passwords + empty
  Twitch/Supabase slots. Fine.
- The **laptop publish bearer was printed into shell logs/tool output
  several times** during bring-up. Regenerate it: change `MTX_LAPTOP_PASS`
  in Pi env, re-render config, restart mediamtx.
- `start-stream/config.py` still has a hardcoded YouTube API key — move to
  env, never commit. Twitch Helix creds belong in Pi env only.

## Inventory
- Hosts: laptop `192.168.2.150` (X11, :1) · pi `tvpi` 192.168.2.181 ·
  vps (ssh host `vps`, unused so far) · Vercel `meystream-stage` ·
  Supabase project `foabpjdrkjuybprnrgzv` (migration pending).
- Pi ports: 8554 RTSP · 1935 RTMP · 8888 HLS · 8889 WebRTC · 9997 API
  (loopback) · 8899 manager. Units: `meystream-mediamtx`, `meystream-manager`.
- Repo: `/mey/citadel/meystream/` (stage/ backend/ scripts/ mediamtx/
  systemd/), workspace-registered, `pnpm dev:stream` (:3001).
- Keyenvolope: stage `.env.local` (Supabase public) · Pi env (all server
  secrets) · Vercel project env (Supabase public pair set).

## Next evolution, in order
1. Rotate the leaked laptop bearer. Apply the Supabase migration; put the
   service key in Pi env; verify presence flips the stage to live.
2. Finish the query hatch + cam PiP CSS, redeploy, point the kiosk with
   params, screenshot the TV showing screen + cam. (Closest win.)
3. Supervise the two ffmpeg publishers (systemd user units + portal-free
   X11 capture) or revive headless OBS for composed output.
4. Fallback loop → Twitch, Helix titles, midnight SAST timer, VPS edge,
   public tiers, RUNBOOK, token rotation.
