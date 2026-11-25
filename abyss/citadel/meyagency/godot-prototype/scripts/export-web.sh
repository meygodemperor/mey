#!/usr/bin/env bash
# Headless web export for Ember Forge.
# Usage: ./scripts/export-web.sh   (GODOT_BIN env override supported)
set -euo pipefail

GODOT_BIN="${GODOT_BIN:-/mey/abyss/opencode/godot-install/Godot_v4.6-stable_linux.x86_64}"
PROTO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="$PROTO_DIR/public/game/build"

mkdir -p "$OUT_DIR"
cd "$PROTO_DIR/game"

if [ ! -d ".godot" ]; then
  echo "--> first import"
  "$GODOT_BIN" --headless --import
fi

echo "--> exporting Web preset"
"$GODOT_BIN" --headless --path . --export-release "Web" "$OUT_DIR/index.html"

echo "--> build output"
ls -la "$OUT_DIR"
du -sh "$OUT_DIR"
