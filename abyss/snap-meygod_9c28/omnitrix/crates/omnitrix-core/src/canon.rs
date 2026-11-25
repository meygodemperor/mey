//! Canon loader — generated JSON bridge to `@meygod/core`.
//!
//! `assets/canon.json` is produced by `scripts/sync-canon.mjs`.
//! Never hand-edit the JSON; re-run the exporter.

use serde::Deserialize;

const CANON_JSON: &str = include_str!("../../../assets/canon.json");

#[derive(Debug, Clone, Deserialize)]
pub struct CanonGlyph {
    pub key: String,
    pub glyph: String,
    pub romanization: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CanonSigil {
    #[serde(rename = "triangleD")]
    pub triangle_d: String,
    #[serde(rename = "eyeD")]
    pub eye_d: String,
    #[serde(rename = "pupilD")]
    pub pupil_d: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct CanonColors {
    pub bg: String,
    pub accent: String,
    pub accent2: String,
    pub text: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Canon {
    #[serde(rename = "canonSize")]
    pub canon_size: usize,
    #[serde(rename = "sacredTwelve")]
    pub sacred_twelve: String,
    pub glyphs: Vec<CanonGlyph>,
    pub sigil: CanonSigil,
    pub colors: CanonColors,
}

impl Canon {
    pub fn load() -> Result<Self, serde_json::Error> {
        serde_json::from_str(CANON_JSON)
    }

    pub fn load_str(s: &str) -> Result<Self, serde_json::Error> {
        serde_json::from_str(s)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const FIXTURE: &str = r##"{
      "canonSize": 666,
      "sacredTwelve": "test",
      "glyphs": [{"key":"om","glyph":"ॐ","romanization":"Om"}],
      "sigil": {"triangleD":"m 0 0 z","eyeD":"m 0 0 z","pupilD":"m 0 0 z"},
      "colors": {"bg":"#0d0303","accent":"#ff0606","accent2":"#ff3939","text":"#ffe2e2"}
    }"##;

    #[test]
    fn parses_fixture() {
        let c = Canon::load_str(FIXTURE).unwrap();
        assert_eq!(c.canon_size, 666);
        assert_eq!(c.glyphs.len(), 1);
        assert_eq!(c.glyphs[0].key, "om");
    }

    #[test]
    fn bundled_canon_parses() {
        // assets/canon.json ships as a placeholder until sync-canon runs;
        // it must still parse and carry the 666 contract.
        let c = Canon::load().unwrap();
        assert_eq!(c.canon_size, 666);
        assert!(!c.glyphs.is_empty());
    }
}
