//! omnitrix-core — shared watch logic, no HAL.
//!
//! Single source of truth for sacred data is `@meygod/core` TypeScript.
//! Rust reads the generated `assets/canon.json` via `include_str!`.
//! Geometry here is a pure port of `core/src/sigil/paths.ts` transforms.

pub mod canon;
pub mod geometry;
pub mod model;

/// Display size for v1 hardware: 3.5" 480x320 portrait.
pub const DISPLAY_WIDTH: u32 = 480;
pub const DISPLAY_HEIGHT: u32 = 320;

/// Touch hold that raises Mey: 666ms of the lore.
pub const MEY_HOLD_MS: u64 = 666;

/// Tap move threshold in pixels.
pub const TAP_SLOP_PX: i32 = 12;
