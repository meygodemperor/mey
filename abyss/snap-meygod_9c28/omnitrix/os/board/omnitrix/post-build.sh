#!/bin/sh
# post-build.sh — runs inside Buildroot after rootfs assembly.
set -eu
BOARD_DIR="$(dirname "$0")"
# Ship display/cmdline into boot partition staging.
mkdir -p "${BINARIES_DIR}/rpi-firmware"
cp "${BOARD_DIR}/config.txt" "${BINARIES_DIR}/rpi-firmware/config.txt"
cp "${BOARD_DIR}/cmdline.txt" "${BINARIES_DIR}/rpi-firmware/cmdline.txt"
# Install systemd unit + udev rule from os/systemd into overlay target.
mkdir -p "${TARGET_DIR}/etc/systemd/system" "${TARGET_DIR}/etc/udev/rules.d"
cp "${BR2_EXTERNAL_OMNITRIX_PATH}/systemd/omnitrix-ui.service" "${TARGET_DIR}/etc/systemd/system/"
cp "${BR2_EXTERNAL_OMNITRIX_PATH}/systemd/99-touchscreen.rules" "${TARGET_DIR}/etc/udev/rules.d/"
mkdir -p "${TARGET_DIR}/etc/systemd/system/multi-user.target.wants"
ln -sf ../omnitrix-ui.service "${TARGET_DIR}/etc/systemd/system/multi-user.target.wants/omnitrix-ui.service"
