#!/bin/bash
# MeyChess Pi-side setup. Idempotent — safe to re-run. Must run as root
# (deploy.sh invokes it via sudo). Architecture (per swkim01
# waveshare-dtoverlays README, "Legacy X Server with Framebuffer Driver"):
# Xorg runs DIRECTLY on the TFT (/dev/fb1, fbtft fb_ili9486, 480x320) via
# the fbdev driver, and the app fills that screen 1:1. Touch needs no
# userspace mapping: the dtoverlay touch params (swapxy/inverty) align the
# ADS7846 axes with the rotated display in-kernel, so the default identity
# Coordinate Transformation Matrix maps the panel 1:1 out of the box.
# No mirror daemon, no xrandr modes, no xinput matrix.
set -euo pipefail

APP_DIR=/home/pi/meychess

apt-get update
apt-get install -y --no-install-recommends \
  stockfish python3-venv python3-pip python3-numpy \
  libsdl2-2.0-0 libsdl2-image-2.0-0 libsdl2-ttf-2.0-0 \
  xserver-xorg-core xserver-xorg-video-fbdev xinit x11-xserver-utils x11-apps \
  xserver-xorg-input-libinput xinput device-tree-compiler

# Xorg straight onto the TFT framebuffer (fbdev refuses with 2
# framebuffers present unless pinned — hence the explicit Device).
mkdir -p /etc/X11/xorg.conf.d
cat > /etc/X11/xorg.conf.d/99-meychess.conf <<'EOF'
Section "ServerLayout"
    Identifier "layout"
    Screen 0 "KioskScreen"
EndSection
Section "Device"
    Identifier "TFT"
    Driver "fbdev"
    Option "fbdev" "/dev/fb1"
EndSection
Section "Screen"
    Identifier "KioskScreen"
    Device "TFT"
    DefaultDepth 16
EndSection
EOF

if [ ! -x "$APP_DIR/venv/bin/python" ]; then
  sudo -u pi python3 -m venv "$APP_DIR/venv"
fi
sudo -u pi "$APP_DIR/venv/bin/pip" install --quiet --upgrade pip
sudo -u pi "$APP_DIR/venv/bin/pip" install --quiet "chess>=2.0.0" "kivy>=2.3.2"

# Console autologin on tty1 (raspi-config "Console Autologin" by hand).
mkdir -p /etc/systemd/system/getty@tty1.service.d
cat > /etc/systemd/system/getty@tty1.service.d/autologin.conf <<'EOF'
[Service]
ExecStart=
ExecStart=-/sbin/agetty -o '-p -f -- \\u' --noclear --autologin pi %I $TERM
EOF
systemctl daemon-reload

# TFT panel driver: waveshare35a overlay (ILI9486+XPT2046, swkim01 dts),
# compiled on-device so redeploys reproduce the working setup.
# rotate=90 puts the display in landscape; swapxy+inverty rotate the
# touchscreen axes to match (README's landscape recipe), so touch lands
# 1:1 with no userspace calibration.
apt-get install -y --no-install-recommends device-tree-compiler
curl -sfL -o /tmp/waveshare35a.dts \
  https://raw.githubusercontent.com/swkim01/waveshare-dtoverlays/master/waveshare35a.dts
dtc -q -@ -I dts -O dtb -o /boot/firmware/overlays/waveshare35a.dtbo /tmp/waveshare35a.dts
WAVESHARE_DTOVERLAY='dtoverlay=waveshare35a,rotate=90,swapxy=1,inverty=1'
if ! grep -q "^dtoverlay=waveshare35a" /boot/firmware/config.txt; then
  printf '\n# 3.5inch RPi LCD (A-clone, ILI9486+XPT2046) on SPI0\n%s\n' \
    "$WAVESHARE_DTOVERLAY" >> /boot/firmware/config.txt
else
  sed -i "s/^dtoverlay=waveshare35a.*/$WAVESHARE_DTOVERLAY/" /boot/firmware/config.txt
fi

# Bare X on the TFT. No WM, no blanking, no mirror, no touch remap.
cat > /home/pi/.xinitrc <<'EOF'
#!/bin/sh
xset s off
xset s noblank
xset -dpms
exec /home/pi/meychess/venv/bin/python /home/pi/meychess/app/main.py --kiosk
EOF
chown pi:pi /home/pi/.xinitrc
chmod +x /home/pi/.xinitrc

# Boot straight into the kiosk on the first console only (SSH unaffected).
PROFILE=/home/pi/.profile
touch "$PROFILE"
if ! grep -q "meychess-startx" "$PROFILE"; then
  cat >> "$PROFILE" <<'EOF'
# meychess-startx: boot straight into the MeyChess kiosk on tty1
if [ -z "$DISPLAY" ] && [ "$(tty)" = "/dev/tty1" ]; then
  exec startx -- -nocursor -s 0 -dpms > /home/pi/.xorg.log 2>&1
fi
EOF
fi
chown pi:pi "$PROFILE"

echo "install done — reboot to take effect"
