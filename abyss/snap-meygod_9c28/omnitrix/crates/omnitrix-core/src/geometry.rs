//! Pure sigil geometry — port of `core/src/sigil/paths.ts` transforms.
//!
//! The SVG `d` strings stay in the canon JSON; this module ports the three
//! point transforms so Rust can map logo-space coords to screen space
//! without a second copy of the artwork.

/// `toLayer1`: (x, y) -> [x - 341.95552, y - 53.816747]
pub fn to_layer1(x: f32, y: f32) -> [f32; 2] {
    [x - 341.95552, y - 53.816747]
}

/// Top triangle: (x, y) -> [x - 326.743331, y - 20.494796]
pub fn top_triangle(x: f32, y: f32) -> [f32; 2] {
    [x - 326.743331, y - 20.494796]
}

/// Bottom triangle: (x, y) -> [x - 326.743325, 257.349743 - y]
pub fn bottom_triangle(x: f32, y: f32) -> [f32; 2] {
    [x - 326.743325, 257.349743 - y]
}

/// Six glyph-gate positions around a center, as-above-so-below order:
/// index 0 = Bodhi above, index 3 = Hero below.
pub fn gate_positions(cx: f32, cy: f32, radius: f32) -> [[f32; 2]; 6] {
    let mut out = [[0.0; 2]; 6];
    for (i, slot) in out.iter_mut().enumerate() {
        // -90deg puts gate 0 at top; clockwise like the star's six directions.
        let a = -std::f32::consts::FRAC_PI_2 + i as f32 * std::f32::consts::FRAC_PI_3;
        slot[0] = cx + radius * a.cos();
        slot[1] = cy + radius * a.sin();
    }
    out
}

/// Fit logo-space bbox (approx 200x240 units after transform) into a square.
pub fn fit_scale(bbox_w: f32, bbox_h: f32, target: f32) -> f32 {
    target / bbox_w.max(bbox_h).max(1.0)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn transforms_match_ts() {
        let [x, y] = to_layer1(443.0, 53.816747);
        assert!((x - 101.04448).abs() < 1e-2 && y.abs() < 1e-3);
        let [x, _] = top_triangle(326.743331, 20.494796);
        assert!(x.abs() < 1e-3);
        let [bx, by] = bottom_triangle(326.743325, 257.349743);
        assert!(bx.abs() < 1e-3 && by.abs() < 1e-3);
    }

    #[test]
    fn six_gates_evenly_spaced() {
        let g = gate_positions(0.0, 0.0, 100.0);
        // gate 0 top, gate 3 bottom
        assert!(g[0][1] < -99.0 && g[0][0].abs() < 1e-3);
        assert!(g[3][1] > 99.0 && g[3][0].abs() < 1e-3);
    }
}
