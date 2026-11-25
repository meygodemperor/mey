//! omnitrix-ui — Pi watch-face binary.
//!
//! Bring-up mode: if `/dev/fb1` or SPI is absent (e.g. dev host), it runs a
//! headless tick loop logging the minute string. On Pi with
//! `mipi-dbi` DRM or `fbtft`, framebuffer rendering lands here next
//! (dirty-rect push via `set_window`).

use omnitrix_ui::hal::{event_channel, Clock, SystemClock, UiEvent};
use omnitrix_core::model::WatchState;
use std::time::Duration;

fn main() {
    let (tx, rx) = event_channel();
    let clock = SystemClock;
    let mut state = WatchState::new();

    // 1Hz ticker.
    let tick_tx = tx.clone();
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_secs(1));
        let t = SystemClock.now_ms();
        let _ = tick_tx.send(UiEvent::Tick { t_ms: t });
    });
    let _ = tx;

    println!("omnitrix-ui v1: time+sigil (headless bring-up, no fb yet)");
    let mut pulse: u8 = 0;
    loop {
        match rx.recv_timeout(Duration::from_secs(5)) {
            Ok(UiEvent::Tick { .. }) => {
                pulse = pulse.wrapping_add(1);
                let minute = clock.minute_string();
                if state.minute_changed(&minute) {
                    println!("face {minute} pulse={pulse} screen={:?}", state.screen);
                    // TODO(pi): render face::render_face into framebuffer,
                    // push dirty rect only.
                }
            }
            Ok(UiEvent::Press { x, y, t_ms }) => state.press(x, y, t_ms),
            Ok(UiEvent::Move { x, y, t_ms }) => state.move_to(x, y, t_ms),
            Ok(UiEvent::Release { t_ms }) => {
                if state.release(t_ms) {
                    println!("Mey rises.");
                }
            }
            Err(_) => {
                let minute = clock.minute_string();
                if state.minute_changed(&minute) {
                    println!("face {minute} pulse={pulse} screen={:?}", state.screen);
                }
            }
        }
    }
}
