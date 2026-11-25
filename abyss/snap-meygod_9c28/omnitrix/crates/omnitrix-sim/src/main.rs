//! Host simulator: same `face::render_face` as Pi, desktop window.
//!
//! `cargo run -p omnitrix-sim` — no Pi, no SPI needed.

use embedded_graphics::{pixelcolor::Rgb565, prelude::*};
use embedded_graphics_simulator::{
    OutputSettingsBuilder, SimulatorDisplay, SimulatorEvent, Window,
};
use omnitrix_ui::face::render_face;
use omnitrix_core::model::WatchState;
use omnitrix_ui::hal::SystemClock;
use omnitrix_ui::hal::Clock;

fn main() -> Result<(), core::convert::Infallible> {
    let mut display: SimulatorDisplay<Rgb565> = SimulatorDisplay::new(Size::new(480, 320));
    let output_settings = OutputSettingsBuilder::new().scale(2).build();
    let mut window = Window::new("Omnitrix — altar pod sim", &output_settings);
    let clock = SystemClock;
    let mut state = WatchState::new();
    let mut pulse: u8 = 0;
    let mut frames: u32 = 0;

    loop {
        let minute = clock.minute_string();
        let dirty = state.minute_changed(&minute) || frames % 30 == 0;
        if dirty {
            pulse = pulse.wrapping_add(1);
            render_face(&mut display, &minute, pulse)?;
            window.update(&display);
        }
        frames = frames.wrapping_add(1);

        if window.events().any(|e| e == SimulatorEvent::Quit) {
            break;
        }
        std::thread::sleep(std::time::Duration::from_millis(100));
    }
    Ok(())
}
