#!/usr/bin/env bash
# fleet-node-install — run ON a fleet node (via ssh from the PC):
#   bash -s <node-name> < scripts/fleet-node-install.sh
#
# Idempotent prep: Node 24 (NodeSource), pnpm 8.15.9 via corepack, mutagen
# agent binary, systemd-linger, node identity file. Code arrival (mutagen)
# and unit installation (scripts/fleet-node-units.sh) happen after this.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

NODE_NAME="${1:?usage: fleet-node-install.sh <naspi|chesspi|vps>}"
case "$NODE_NAME" in naspi|chesspi|vps) ;; *) echo "unknown node: $NODE_NAME" >&2; exit 1;; esac

echo "[fleet-install] node=$NODE_NAME user=$(whoami) arch=$(uname -m)"

# --- mutagen agent (PC pushes code with it; remote PATH must resolve it) ----
# Note: a running mutagen session auto-installs its agent on the node, so a
# failure here is a warning, not fatal — the deeper check is a live session.
if ! command -v mutagen >/dev/null 2>&1 && [ ! -x /usr/local/bin/mutagen ]; then
  case "$(uname -m)" in
    aarch64|arm64) MUT_ARCH=linux_arm64 ;;
    x86_64|amd64) MUT_ARCH=linux_amd64 ;;
    *) echo "[fleet-install] unsupported arch $(uname -m) — skipping mutagen pre-install" ;;
  esac
  if [ -n "${MUT_ARCH:-}" ]; then
    TMP="$(mktemp -d)"
    if curl -fsSL -o "$TMP/m.tgz" "https://github.com/mutagen-io/mutagen/releases/download/v0.18.1/mutagen_${MUT_ARCH}_v0.18.1.tar.gz" \
       && tar -xzf "$TMP/m.tgz" -C "$TMP" \
       && sudo install -m755 "$TMP/mutagen" /usr/local/bin/mutagen; then
      echo "[fleet-install] mutagen pre-installed"
    else
      echo "[fleet-install] WARNING: mutagen pre-install failed — relying on the session-managed agent"
    fi
    rm -rf "$TMP"
  fi
fi
command -v mutagen && mutagen version || echo "[fleet-install] mutagen not on PATH (session agent may still serve syncs)"

# --- Node 24 -------------------------------------------------------------------
NODE_MAJOR="$(node -v 2>/dev/null | sed -E 's/^v([0-9]+).*/\1/' || echo 0)"
if [ "$NODE_MAJOR" != "24" ]; then
  echo "[fleet-install] installing Node 24 via NodeSource…"
  curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
  sudo apt-get update -qq
  sudo apt-get install -y -qq nodejs
fi
node -v

# --- pnpm 8.15.9 (workspace pin) ------------------------------------------------
if ! command -v corepack >/dev/null 2>&1; then
  sudo npm install -g pnpm@8.15.9
else
  sudo corepack enable
  sudo corepack prepare pnpm@8.15.9 --activate || sudo npm install -g pnpm@8.15.9
fi
pnpm --version

# --- linger + identity -----------------------------------------------------------
sudo loginctl enable-linger "$(whoami)" || true
mkdir -p "$HOME/.config/meyfleet" "$HOME/mey/citadel" "$HOME/.config/systemd/user"
printf 'FLEET_NODE=%s\n' "$NODE_NAME" > "$HOME/.config/meyfleet/node.env"

echo "[fleet-install] prep done for $NODE_NAME"
