# MeyGOD Omnitrix

Prototype smartwatch — custom Rust UI on minimal Linux (Buildroot), Raspberry Pi Zero 2 W + 3.5" 480x320 ILI9486/ILI9488 + XPT2046 touch.

v1 scope: **time + sigil watch face only**, desk altar pod form factor (not wrist — Pi has no sleep, ~2-3h on 1000mAh).

## Layout

```
omnitrix/
  os/                     # Buildroot image config (this task's focus)
    omnitrix_defconfig    # board defconfig
    board/omnitrix/       # config.txt, cmdline.txt, post-build.sh
    rootfs-overlay/       # /opt/omnitrix, systemd unit, udev rules
    systemd/              # omnitrix-ui.service source
    README.md             # flashing + bring-up runbook
  crates/
    omnitrix-core/        # shared types, canon loader, sigil geometry (no HAL)
    omnitrix-ui/          # watch-face binary (embedded-graphics, SPI-native)
    omnitrix-sim/         # host simulator (same face logic, desktop window)
  assets/
    canon.json            # GENERATED from @meygod/core — never hand-edit
    canon.schema.json
  scripts/
    sync-canon.mjs        # TS -> JSON exporter
```

## Quick start (host sim, no Pi needed)

```bash
cargo run -p omnitrix-sim
cargo test -p omnitrix-core
```

## Pi build

```bash
rustup target add aarch64-unknown-linux-gnu
cargo install cross
cross build -p omnitrix-ui --release --target aarch64-unknown-linux-gnu
# scp to Pi, see os/README.md
```

## Canon rule

`@meygod/core` (`core/src/glyphs.ts`, `sigil/paths.ts`, `tokens.ts`) is the single source of truth. Rust reads `assets/canon.json` via `include_str!`. Update only via:

```bash
node scripts/sync-canon.mjs  # from religion org root with ../core present
```

## Hardware (v1 BOM)

Pi Zero 2 W + 3.5" ILI9486+XPT2046 HAT + UPS HAT(C) 1000mAh + DS3231 RTC + EC11 crown + 2x buttons + 32GB A1 SD + 5V/2.5A PSU. ~$95-130.
