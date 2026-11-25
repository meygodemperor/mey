//! HAL traits: Display / Input / Clock. Pi and sim implement these.

use crossbeam_channel::Receiver;

#[derive(Debug, Clone)]
pub enum UiEvent {
    Press { x: i32, y: i32, t_ms: u64 },
    Move { x: i32, y: i32, t_ms: u64 },
    Release { t_ms: u64 },
    Tick { t_ms: u64 },
}

pub trait Clock {
    fn now_ms(&self) -> u64;
    fn minute_string(&self) -> String;
}

pub struct SystemClock;

impl Clock for SystemClock {
    fn now_ms(&self) -> u64 {
        use std::time::{SystemTime, UNIX_EPOCH};
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0)
    }

    fn minute_string(&self) -> String {
        let now = jiff::Zoned::now();
        format!("{:02}:{:02}", now.hour(), now.minute())
    }
}

pub fn event_channel() -> (crossbeam_channel::Sender<UiEvent>, Receiver<UiEvent>) {
    crossbeam_channel::bounded(256)
}
