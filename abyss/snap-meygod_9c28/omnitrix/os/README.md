# os/ — Buildroot watch OS for the altar pod

## Build the image

```bash
git clone https://github.com/buildroot/buildroot.git os/buildroot
make -C os/buildroot BR2_EXTERNAL=$PWD/os omnitrix_defconfig
make -C os/buildroot -j$(nproc)
# output: os/buildroot/output/images/sdcard.img -> flash with rpi-imager
```

## Deploy the Rust UI

```bash
cross build -p omnitrix-ui --release --target aarch64-unknown-linux-gnu
scp target/aarch64-unknown-linux-gnu/release/omnitrix-ui root@omnitrix:/opt/omnitrix/
ssh root@omnitrix systemctl restart omnitrix-ui
```

## Bring-up checklist

1. `ls /dev/dri/card* /dev/fb* /dev/input/event* /dev/input/touchscreen`
2. `modetest -c`, `evtest /dev/input/touchscreen`
3. `i2cdetect -y 1` (DS3231 at 0x68), `hwclock -r`
4. Calibrate touch -> write `/data/touch.cal`
5. `systemctl status omnitrix-ui`, pull-plug 20x on RO rootfs.

## Notes

* 3.5" 480x320 fullscreen push @32MHz ≈ 13fps — partial refresh only.
* Bookworm trap: edit `/boot/firmware/config.txt`, never `/boot/config.txt`.
* Touch SPI slow (≤2MHz), display fast (32MHz) — separate `speed=` per CS.
