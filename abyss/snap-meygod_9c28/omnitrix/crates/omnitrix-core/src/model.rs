//! Watch state model: time + cast stack, UI-agnostic.

use crate::{MEY_HOLD_MS, TAP_SLOP_PX};

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Screen {
    WatchFace,
    MeyRise,
}

#[derive(Debug, Clone)]
pub struct WatchState {
    pub screen: Screen,
    /// Last rendered minute string, to skip SPI pushes when unchanged.
    pub last_minute: String,
    /// Press-and-hold tracking for the 666ms Mey rise.
    press_start_ms: Option<u64>,
    press_pos: Option<(i32, i32)>,
}

impl WatchState {
    pub fn new() -> Self {
        Self {
            screen: Screen::WatchFace,
            last_minute: String::new(),
            press_start_ms: None,
            press_pos: None,
        }
    }

    pub fn press(&mut self, x: i32, y: i32, now_ms: u64) {
        self.press_start_ms = Some(now_ms);
        self.press_pos = Some((x, y));
    }

    pub fn move_to(&mut self, x: i32, y: i32, now_ms: u64) {
        if let (Some(t0), Some((x0, y0))) = (self.press_start_ms, self.press_pos) {
            let moved = (x - x0).abs().max((y - y0).abs()) > TAP_SLOP_PX;
            if moved {
                self.press_start_ms = None;
                self.press_pos = None;
            } else if now_ms.saturating_sub(t0) >= MEY_HOLD_MS {
                self.screen = Screen::MeyRise;
            }
        }
    }

    pub fn release(&mut self, now_ms: u64) -> bool {
        // Returns true if this release completed a Mey rise.
        let rose = self.screen == Screen::MeyRise;
        if let Some(t0) = self.press_start_ms {
            if now_ms.saturating_sub(t0) >= MEY_HOLD_MS {
                self.screen = Screen::MeyRise;
                self.press_start_ms = None;
                return true;
            }
        }
        self.press_start_ms = None;
        self.press_pos = None;
        rose
    }

    pub fn dismiss_mey(&mut self) {
        self.screen = Screen::WatchFace;
    }

    /// True when the minute text changed and a redraw is warranted.
    pub fn minute_changed(&mut self, minute: &str) -> bool {
        if self.last_minute != minute {
            self.last_minute = minute.to_string();
            true
        } else {
            false
        }
    }
}

impl Default for WatchState {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hold_raises_mey() {
        let mut s = WatchState::new();
        s.press(100, 100, 0);
        s.move_to(101, 100, 700);
        assert_eq!(s.screen, Screen::MeyRise);
    }

    #[test]
    fn drag_cancels_hold() {
        let mut s = WatchState::new();
        s.press(100, 100, 0);
        s.move_to(200, 200, 700);
        assert_eq!(s.screen, Screen::WatchFace);
    }

    #[test]
    fn minute_gate() {
        let mut s = WatchState::new();
        assert!(s.minute_changed("12:00"));
        assert!(!s.minute_changed("12:00"));
        assert!(s.minute_changed("12:01"));
    }
}
