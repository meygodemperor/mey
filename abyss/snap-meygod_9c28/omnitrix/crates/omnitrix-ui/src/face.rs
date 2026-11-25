//! Watch-face layout: time + sigil + six gates.
//!
//! Shared by the Pi binary and the host simulator. No HAL here —
//! `render_*` functions draw into any `embedded-graphics` target.

use embedded_graphics::{
    mono_font::{ascii::FONT_10X20, MonoTextStyle},
    pixelcolor::Rgb565,
    prelude::*,
    primitives::{Circle, Line, PrimitiveStyle},
    text::Text,
};
use omnitrix_core::{geometry::gate_positions, DISPLAY_HEIGHT, DISPLAY_WIDTH};

pub const BG: Rgb565 = Rgb565::BLACK;
pub const ACCENT: Rgb565 = Rgb565::new(31, 0, 0);
pub const ACCENT_DIM: Rgb565 = Rgb565::new(16, 0, 0);
pub const TEXT_C: Rgb565 = Rgb565::WHITE;

pub struct FaceLayout {
    pub cx: f32,
    pub cy: f32,
    pub sigil_r: f32,
    pub gate_r: f32,
}

impl FaceLayout {
    /// 480x320 landscape pod: sigil left-of-center, time right column.
    pub fn v1_35() -> Self {
        Self {
            cx: DISPLAY_WIDTH as f32 * 0.38,
            cy: DISPLAY_HEIGHT as f32 * 0.52,
            sigil_r: 95.0,
            gate_r: 118.0,
        }
    }
}

pub fn render_face<D>(target: &mut D, time_str: &str, pulse: u8) -> Result<(), D::Error>
where
    D: DrawTarget<Color = Rgb565>,
{
    target.clear(BG)?;
    let layout = FaceLayout::v1_35();
    let style = PrimitiveStyle::with_stroke(if pulse % 2 == 0 { ACCENT } else { ACCENT_DIM }, 2);

    // Hexagram: two overlapping triangles around center.
    let (cx, cy, r) = (layout.cx as i32, layout.cy as i32, layout.sigil_r as i32);
    for k in 0..2 {
        let rot = k as f32 * std::f32::consts::PI;
        let pts = (0..3).map(|i| {
            let a = rot + i as f32 * 2.0 * std::f32::consts::PI / 3.0 - std::f32::consts::FRAC_PI_2;
            Point::new(
                cx + (r as f32 * a.cos()) as i32,
                cy + (r as f32 * a.sin()) as i32,
            )
        });
        let pts: Vec<Point> = pts.collect();
        for w in pts.windows(2) {
            Line::new(w[0], w[1]).into_styled(style).draw(target)?;
        }
        Line::new(pts[2], pts[0]).into_styled(style).draw(target)?;
    }

    // Eye + pupil.
    Circle::with_center(Point::new(cx, cy), 56)
        .into_styled(style)
        .draw(target)?;
    Circle::with_center(Point::new(cx, cy), 18)
        .into_styled(PrimitiveStyle::with_fill(TEXT_C))
        .draw(target)?;

    // Six gates.
    for [gx, gy] in gate_positions(layout.cx, layout.cy, layout.gate_r) {
        Circle::with_center(Point::new(gx as i32, gy as i32), 14)
            .into_styled(style)
            .draw(target)?;
    }

    // Time, right column.
    let text_style = MonoTextStyle::new(&FONT_10X20, TEXT_C);
    Text::new(time_str, Point::new(330, 120), text_style).draw(target)?;
    Text::new("MEYGOD", Point::new(330, 150), text_style).draw(target)?;
    Text::new("OMNITRIX", Point::new(330, 175), text_style).draw(target)?;

    Ok(())
}
