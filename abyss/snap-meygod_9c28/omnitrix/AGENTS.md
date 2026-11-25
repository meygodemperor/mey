# Omnitrix — technical handbook (bones, not spirit)

The soul lives in `religion/AGENTS.md`. This file is build/run notes only.

## Stack

* **OS:** Buildroot, `aarch64`, BusyBox init, RO rootfs + RW `/data`. Config in `os/`.
* **Display:** 3.5" 480x320 ILI9486/ILI9488 SPI @32MHz + XPT2046 touch (ADS7846-compatible).
* **UI:** Rust `embedded-graphics 0.8` + `mipidsi` + `display-interface-spi` + `linux-embedded-hal`, input via `evdev`, fonts via `fontdue`, time via `jiff`, optional AA via `tiny-skia`.
* **What we reject on SPI:** Slint-LinuxKMS / Iced / egui+DRM / raw drm-rs — all assume `/dev/dri` connectors, wrong bus for SPI TFT.

## Commands

```bash
cargo run -p omnitrix-sim          # desktop watch-face simulator
cargo test -p omnitrix-core        # canon parity + geometry tests
cargo clippy --workspace           # lint
cross build -p omnitrix-ui --release --target aarch64-unknown-linux-gnu
node scripts/sync-canon.mjs        # regenerate assets/canon.json from ../core
```

## Display bring-up

1. `os/board/omnitrix/config.txt`: `mipi-dbi-spi` panel overlay + `ads7846` touch overlay.
2. Verify: `ls /dev/dri/card* /dev/fb* /dev/input/event*`, `modetest`, `evtest`.
3. Touch cal stored at `/data/touch.cal`; rotation must agree between MADCTL + `swapxy/invx/invy`.

## Conventions

* `omnitrix-core` has zero HAL — pure logic, unit-tested on host.
* `face.rs` is shared logic; only HAL impls differ (`pi` vs `sim` features).
* Partial refresh only: `set_window(dirty_rect)`, 1fps idle, 15fps max. Full 480x320 push @32MHz ≈ 13fps ceiling.
* Never write to `/` at runtime — state to `/data`, atomic rename + fsync.
