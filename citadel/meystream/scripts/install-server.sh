#!/usr/bin/env bash
# MeyStream server installer — run on the laptop, deploys over ssh.
# Usage: scripts/install-server.sh [pi|vps]   (default: pi)
#
# pi:  MediaMTX router + dirs + env + systemd unit on tvpi (idempotent).
# vps: edge target — lands in the VPS Edge milestone.
set -euo pipefail

TARGET="${1:-pi}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STREAM_ROOT="$(cd "$HERE/.." && pwd)"
MEDIAMTX_VERSION="1.21.2"

if [[ "$TARGET" == "vps" ]]; then
  echo "meystream install-server (vps): lands in the VPS Edge milestone."
  exit 1
fi

if [[ "$TARGET" != "pi" ]]; then
  echo "usage: install-server.sh [pi|vps]" >&2
  exit 2
fi

SSH="ssh -o ConnectTimeout=10 tvpi"
SCP="scp -o ConnectTimeout=10"

echo "▸ MeyStream server → pi (tvpi), MediaMTX $MEDIAMTX_VERSION"

# --- 1. Pi prerequisites -----------------------------------------------------
$SSH "sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg curl gettext-base 2>&1 | tail -1"

# --- 2. Layout ----------------------------------------------------------------
$SSH "sudo mkdir -p /opt/meystream/bin /opt/meystream/etc && sudo chown -R will:will /opt/meystream && ffmpeg -version 2>/dev/null | head -1"

# --- 3. MediaMTX binary (pinned, arm64) ---------------------------------------
$SSH "test -x /opt/meystream/bin/mediamtx && /opt/meystream/bin/mediamtx --version 2>/dev/null | grep -q '$MEDIAMTX_VERSION' && echo mediamtx-ok || ( \
  curl -sL -o /tmp/mediamtx.tgz 'https://github.com/bluenviron/mediamtx/releases/download/v$MEDIAMTX_VERSION/mediamtx_v${MEDIAMTX_VERSION}_linux_arm64.tar.gz' && \
  tar -xzf /tmp/mediamtx.tgz -C /tmp mediamtx && \
  install -m 0755 /tmp/mediamtx /opt/meystream/bin/mediamtx && \
  rm -f /tmp/mediamtx /tmp/mediamtx.tgz && \
  /opt/meystream/bin/mediamtx --version )"

# --- 4. Secrets (generated once, 0600, never committed) ------------------------
$SSH "test -f /opt/meystream/etc/env || ( \
  umask 077; \
  { echo '# MeyStream Pi secrets — generated, do not commit.'; \
    echo \"MTX_API_PASS='\$(openssl rand -hex 33)'\"; \
    echo \"MTX_LAPTOP_PASS='\$(openssl rand -hex 33)'\"; \
    echo \"MTX_FALLBACK_PASS='\$(openssl rand -hex 33)'\"; \
    echo \"MTX_VIEW_PASS='\$(openssl rand -hex 33)'\"; \
    echo \"MTX_TWITCH_KEY=''\"; \
    echo \"MTX_EDGE_BEARER=''\"; } > /opt/meystream/etc/env ); \
  chmod 0600 /opt/meystream/etc/env; ls -l /opt/meystream/etc/env"

# --- 5. Render config -----------------------------------------------------------
# shellcheck disable=SC2087
$SCP "$STREAM_ROOT/mediamtx/mediamtx.pi.yml.template" tvpi:/tmp/mediamtx.pi.yml.template
$SSH "set -a; . /opt/meystream/etc/env; set +a; \
  envsubst '\$MTX_API_PASS \$MTX_LAPTOP_PASS \$MTX_FALLBACK_PASS \$MTX_VIEW_PASS \$MTX_EDGE_BEARER \$MTX_TWITCH_KEY' \
  < /tmp/mediamtx.pi.yml.template > /opt/meystream/etc/mediamtx.yml && \
  rm -f /tmp/mediamtx.pi.yml.template && \
  grep -c 'pass:' /opt/meystream/etc/mediamtx.yml && \
  ! grep -q 'MTX_' /opt/meystream/etc/mediamtx.yml && echo config-rendered"

# --- 6. systemd ------------------------------------------------------------------
$SCP "$STREAM_ROOT/systemd/meystream-mediamtx.service" tvpi:/tmp/meystream-mediamtx.service
$SSH "sudo install -m 0644 /tmp/meystream-mediamtx.service /etc/systemd/system/meystream-mediamtx.service && \
  rm -f /tmp/meystream-mediamtx.service && \
  sudo systemctl daemon-reload && sudo systemctl enable meystream-mediamtx.service && sudo systemctl restart meystream-mediamtx.service"

# --- 7. Health --------------------------------------------------------------------
sleep 3
$SSH "systemctl is-active meystream-mediamtx.service && curl -s -u manager:\$(set -a; . /opt/meystream/etc/env; set +a; printf %s \"\$MTX_API_PASS\") http://127.0.0.1:9997/v3/config/global/get | head -c 120; echo"

# --- 8. Manager (stdlib-only python, synced from this repo) ---------------------
tar -czf - -C "$STREAM_ROOT/backend/src" meystream | $SSH "mkdir -p /opt/meystream/lib && tar -xzf - -C /opt/meystream/lib"
$SSH "for K in SUPABASE_URL SUPABASE_SERVICE_KEY MEYSTREAM_HTTP_PORT MEYSTREAM_WHIP_URL MEYSTREAM_CAM_WHIP_URL; do grep -q \"^\$K=\" /opt/meystream/etc/env || echo \"\$K=''\" >> /opt/meystream/etc/env; done; chmod 0600 /opt/meystream/etc/env"
$SCP "$STREAM_ROOT/systemd/meystream-manager.service" tvpi:/tmp/meystream-manager.service
$SSH "sudo install -m 0644 /tmp/meystream-manager.service /etc/systemd/system/meystream-manager.service && \
  rm -f /tmp/meystream-manager.service && \
  sudo systemctl daemon-reload && sudo systemctl enable meystream-manager.service && sudo systemctl restart meystream-manager.service"
sleep 12
$SSH "systemctl is-active meystream-manager.service && curl -s http://127.0.0.1:8899/status; echo"

echo "▸ done. LAN endpoints:"
echo "  RTSP  rtsp://192.168.2.181:8554/live   (publish: user laptop)"
echo "  WHEP  http://192.168.2.181:8889/live/whep  (playback: viewer token)"
echo "  HLS   http://192.168.2.181:8888/live/index.m3u8"
echo "  API   127.0.0.1:9997 (loopback, manager only)"
