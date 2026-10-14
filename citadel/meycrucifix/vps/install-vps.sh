#!/usr/bin/env bash
# MeyCrucifix VPS installer — run ONCE on the VPS (as a sudoer).
# Installs ffmpeg, MediaMTX (static binary), the nginx site, and the
# systemd units. Generates publish secrets into /etc/meycrucifix/env (0600).
# Existing nginx domains are untouched (separate site file, `nginx -t` first).
#
# Usage: copy this dir to the VPS, then:  sudo ./install-vps.sh
set -euo pipefail

SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
APP_USER="meycrucifix"
APP_DIR="/opt/meycrucifix"
ENV_DIR="/etc/meycrucifix"

if [ "$(id -u)" -ne 0 ]; then
  echo "run as root: sudo ./install-vps.sh" >&2
  exit 1
fi

echo "==> packages (ffmpeg, nginx, curl)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq ffmpeg nginx curl gettext-base

echo "==> user + dirs"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$APP_DIR/bin" "$APP_DIR/www/vendor" "$ENV_DIR"
chown -R "$APP_USER:$APP_USER" "$APP_DIR"
chmod 700 "$ENV_DIR"

echo "==> mediamtx binary"
if [ ! -x "$APP_DIR/bin/mediamtx" ]; then
  TAG="$(curl -s --max-time 20 https://api.github.com/repos/bluenviron/mediamtx/releases/latest | grep -oE '"tag_name": *"[^"]+"' | head -1 | cut -d'"' -f4)"
  [ -n "$TAG" ] || { echo "could not resolve mediamtx release" >&2; exit 1; }
  echo "    release $TAG"
  curl -sL --retry 3 --retry-all-errors --max-time 180 -o /tmp/mediamtx.tar.gz \
    "https://github.com/bluenviron/mediamtx/releases/download/${TAG}/mediamtx_${TAG}_linux_amd64.tar.gz"
  tar -tzf /tmp/mediamtx.tar.gz >/dev/null || { echo "mediamtx download corrupt, aborting" >&2; exit 1; }
  tar -xzf /tmp/mediamtx.tar.gz -C "$APP_DIR/bin" mediamtx
  rm -f /tmp/mediamtx.tar.gz
  chown "$APP_USER:$APP_USER" "$APP_DIR/bin/mediamtx"
  chmod 755 "$APP_DIR/bin/mediamtx"
else
  echo "    already present, skipping download"
fi

echo "==> secrets"
ENV_FILE="$ENV_DIR/env"
if [ ! -f "$ENV_FILE" ]; then
  {
    echo "# MeyCrucifix VPS secrets — generated, do not commit."
    echo "MTX_LAPTOP_PASS=$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 32)"
    echo "MTX_PICAM_PASS=$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 32)"
    echo "MTX_COMPOSER_PASS=$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 32)"
  } > "$ENV_FILE"
  chmod 600 "$ENV_FILE"
  echo "    generated $ENV_FILE"
else
  echo "    $ENV_FILE exists, keeping"
fi

echo "==> mediamtx config (rendered)"
# shellcheck disable=SC1090
set -a; . "$ENV_FILE"; set +a
envsubst < "$SRC_DIR/mediamtx.yml.template" > "$APP_DIR/mediamtx.yml"
chown "$APP_USER:$APP_USER" "$APP_DIR/mediamtx.yml"
chmod 640 "$APP_DIR/mediamtx.yml"

echo "==> scripts + viewer"
install -o "$APP_USER" -g "$APP_USER" -m 755 "$SRC_DIR/composer.sh" "$APP_DIR/composer.sh"
cp "$SRC_DIR/www/index.html" "$APP_DIR/www/index.html"
[ -f "$SRC_DIR/www/vendor/hls.min.js" ] && cp "$SRC_DIR/www/vendor/hls.min.js" "$APP_DIR/www/vendor/hls.min.js"
chown -R "$APP_USER:$APP_USER" "$APP_DIR/www"

echo "==> systemd units"
install -m 644 "$SRC_DIR/meycrucifix-mediamtx.service" /etc/systemd/system/
install -m 644 "$SRC_DIR/meycrucifix-composer.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now meycrucifix-mediamtx.service
systemctl enable --now meycrucifix-composer.service

echo "==> nginx site"
install -m 644 "$SRC_DIR/nginx-meycrucifix.conf" /etc/nginx/sites-enabled/meycrucifix
nginx -t && systemctl reload nginx

echo "==> status"
systemctl --no-pager --lines=3 status meycrucifix-mediamtx.service meycrucifix-composer.service | head -20
echo
echo "Publish credentials are in $ENV_FILE (show once, distribute by hand):"
grep -E "LAPTOP|PICAM" "$ENV_FILE" | sed -E 's/(PASS=).{8}/\\1********/'
echo "Viewer: http://<this-host>/crucifix/"
