from src.heroes.matchers import match_all_patterns
from src.heroes.defaults import TYPE_DEFAULTS


def test_type_defaults_exist():
    for t in ("person", "nation", "sports_team", "crypto", "corporation", "organization"):
        assert t in TYPE_DEFAULTS, f"Missing default for {t}"
        assert "cult" in TYPE_DEFAULTS[t]
        assert "title" in TYPE_DEFAULTS[t]
        assert "bio" in TYPE_DEFAULTS[t]
        assert "mp" in TYPE_DEFAULTS[t]


def test_match_person_pattern():
    matches = match_all_patterns("Elon Musk announced a new Tesla model")
    names = [m.display_name for m in matches]
    assert "Elon Musk" in names
    assert "Tesla" in names

    elon = next(m for m in matches if m.display_name == "Elon Musk")
    assert elon.hero_type == "person"


def test_match_nation_pattern():
    matches = match_all_patterns("The United States and China signed a trade deal")
    names = [m.display_name for m in matches]
    assert "United States" in names
    assert "China" in names


def test_match_crypto():
    matches = match_all_patterns("Bitcoin price prediction for 2026")
    names = [m.display_name for m in matches]
    assert "Bitcoin" in names


def test_match_corporation():
    matches = match_all_patterns("Apple reported quarterly earnings today")
    names = [m.display_name for m in matches]
    assert "Apple" in names


def test_no_false_positives():
    matches = match_all_patterns("The weather is nice today")
    assert len(matches) == 0
