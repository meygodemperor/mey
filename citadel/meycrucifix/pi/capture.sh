#!/usr/bin/env bash
# MeyCrucifix — capture the kiosk screen and mix audio into the local
# `streamout` RTSP path. The interface on screen IS the program, so there is
# no compositor here: one x11grab input, one hardware H.264 encode.
#
# Audio is best-effort and always ends with something usable:
#   desktop audio (the laptop's `screen` RTSP track) + USB mic → amix
#   mic only / desktop only when the other is missing
#   silence when neither is present (a silent stream beats a dead one)
set -uo pipefail

export DISPLAY="${DISPLAY:-:0}"

CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/meycrucifix"
mkdir -p "$CACHE"
PID_FILE="$CACHE/capture.pid"
FFMPEG_PID=""

cleanup() {
  rm -f "$PID_FILE"
  if [ -n "$FFMPEG_PID" ] && kill -0 "$FFMPEG_PID" 2>/dev/null; then
    kill -TERM "$FFMPEG_PID" 2>/dev/null || true
    wait "$FFMPEG_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM
echo "$$" > "$PID_FILE"

SIZE="${STAGE_FORCE_SIZE:-}"
if [ -z "$SIZE" ]; then
  SIZE="$(xrandr --current 2>/dev/null | grep -oE '[0-9]+x[0-9]+' | head -1)"
fi
SIZE="${SIZE:-1280x720}"

# If the screen changes under us (TV hotplug, mode change), stop so the
# supervisor restarts the capture at the new size instead of cropping.
if [ -z "${STAGE_FORCE_SIZE:-}" ]; then
  (
    while sleep 5; do
      now="$(xrandr --current 2>/dev/null | grep -oE '[0-9]+x[0-9]+' | head -1)"
      if [ -n "$now" ] && [ "$now" != "$SIZE" ]; then
        echo "capture: screen changed $SIZE -> $now, restarting"
        kill -TERM "$PPID" 2>/dev/null || true
        break
      fi
    done
  ) &
fi
FPS="${STAGE_FPS:-20}"
# The stage still renders 1280x720 on the TV; the stream is 540p.
# The host feeds are 15 fps, so a 20 fps capture is enough and leaves the
# Pi 4 headroom for the HLS player and the Twitch pusher. Scaling in
# the capture (not the encoder) keeps the TV sharp and drops the encoder input
# to a size the Pi 4 can hold at 30 fps with headroom.
OUT_SIZE="${STAGE_OUT_SIZE:-960x540}"
BITRATE="${STAGE_BITRATE:-3000k}"
OUT="${STREAM_URL:-rtsp://127.0.0.1:8556/streamout}"
MEDIA="${STAGE_MEDIA:-rtsp://127.0.0.1:8556}"
MIC="${AUDIO_SOURCE:-alsa_input.usb-ME6S_c1_ME6S-00.mono-fallback}"
# The webcam and screen arrive through HLS, which is ~1 s behind the local
# mic. Delay the mic and desktop audio to match the pictures; webcam/mic is
# the priority. Tune with STAGE_MIC_DELAY_MS / STAGE_DESK_DELAY_MS.
MIC_DELAY="${STAGE_MIC_DELAY_MS:-2000}"
DESK_DELAY="${STAGE_DESK_DELAY_MS:-1800}"
# The colour-bar test proved the V4L2 encoder auto-negotiates a format whose
# U/V order is swapped when fed x11grab's BGR0. Forcing yuv420p fixes it.
# Keep this explicit; do not remove.
VF=""
if [ "$OUT_SIZE" != "$SIZE" ]; then
  VF="scale=${OUT_SIZE//x/:}:flags=fast_bilinear"
fi

desktop=0
if timeout 6 ffprobe -v error -select_streams a:0 -show_entries stream=codec_type -of csv=p=0 \
  "$MEDIA/screen" 2>/dev/null | grep -q audio; then
  desktop=1
fi

mic=0
if pactl list short sources 2>/dev/null | grep -Fq "$MIC"; then
  mic=1
fi

echo "capture: ${SIZE}@${FPS} -> ${OUT_SIZE} audio desktop=${desktop} mic=${mic} -> ${OUT}"

inputs=(-f x11grab -draw_mouse 0 -video_size "$SIZE" -framerate "$FPS" -i "$DISPLAY")
map=(-map 0:v)
filter=""
index=1
desk_idx=-1
mic_idx=-1

if [ "$desktop" = 1 ]; then
  # A mid-stream stall on the laptop feed must not wedge the amix. Without
  # this the RTSP read waits forever, the mic is stuck behind it, and video
  # keeps flowing with a silent audio track (the 16 Nov failure).
  inputs+=(-rtsp_transport tcp -timeout 5000000 -thread_queue_size 512 -i "$MEDIA/screen")
  desk_idx=$index
  index=$((index + 1))
fi

if [ "$mic" = 1 ]; then
  inputs+=(-f pulse -thread_queue_size 512 -i "$MIC")
  mic_idx=$index
  index=$((index + 1))
fi

ARESAMPLE="aresample=async=1:min_hard_comp=0.1:first_pts=0"
MIC_CHAIN="highpass=f=100,afftdn=nf=-25:nr=12,volume=12dB,alimiter=limit=0.95,${ARESAMPLE},adelay=${MIC_DELAY}"
DESK_CHAIN="${ARESAMPLE},adelay=${DESK_DELAY}|${DESK_DELAY}"
LIMIT="volume=10dB,alimiter=limit=0.95"

if [ "$desktop" = 1 ] && [ "$mic" = 1 ]; then
  filter="[${desk_idx}:a]${DESK_CHAIN}[a1];[${mic_idx}:a]${MIC_CHAIN}[a2];[a1][a2]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0,${LIMIT}[aout]"
  map+=(-map "[aout]")
elif [ "$mic" = 1 ]; then
  filter="[${mic_idx}:a]${MIC_CHAIN},${LIMIT}[aout]"
  map+=(-map "[aout]")
elif [ "$desktop" = 1 ]; then
  filter="[${desk_idx}:a]${DESK_CHAIN},${LIMIT}[aout]"
  map+=(-map "[aout]")
else
  inputs+=(-f lavfi -i "anullsrc=channel_layout=stereo:sample_rate=48000")
  map+=(-map "${index}:a")
fi

args=(-hide_banner -loglevel warning -nostdin "${inputs[@]}")
if [ -n "$filter" ]; then
  args+=(-filter_complex "$filter")
fi
if [ -n "$VF" ]; then
  args+=(-vf "$VF")
fi
args+=(
  "${map[@]}"
  -c:v h264_v4l2m2m -pix_fmt yuv420p -b:v "$BITRATE" -maxrate "$BITRATE" -bufsize "$BITRATE"
  -g $((FPS * 2))
  -c:a aac -b:a 160k -ac 2 -ar 48000
  -fps_mode cfr
  -f rtsp -rtsp_transport tcp "$OUT"
)

ffmpeg "${args[@]}" &
FFMPEG_PID=$!
wait "$FFMPEG_PID"
