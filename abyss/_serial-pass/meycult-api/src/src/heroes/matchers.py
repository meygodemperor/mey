from dataclasses import dataclass
from src.heroes.patterns import persons, nations, sports_teams, cryptos, corporations, organizations


@dataclass
class PatternMatch:
    display_name: str
    hero_type: str
    source_text: str
    match_length: int


ALL_PATTERN_MODULES = [
    (persons, "person"),
    (nations, "nation"),
    (sports_teams, "sports_team"),
    (cryptos, "crypto"),
    (corporations, "corporation"),
    (organizations, "organization"),
]


def match_all_patterns(text: str) -> list[PatternMatch]:
    results: list[PatternMatch] = []

    for module, hero_type in ALL_PATTERN_MODULES:
        for item in getattr(module, "PATTERNS", []):
            regex = item[0]
            display_name = item[1]
            match = regex.search(text)
            if match:
                results.append(PatternMatch(
                    display_name=display_name,
                    hero_type=hero_type,
                    source_text=match.group(),
                    match_length=len(match.group()),
                ))

    results.sort(key=lambda m: m.match_length, reverse=True)
    return results


def fuzzy_match_hero_in_db(db, name: str) -> str | None:
    import difflib
    result = db.table("heroes").select("hero_id, name").execute()
    if not result.data:
        return None
    names = [(h["name"], h["hero_id"]) for h in result.data]
    matches = difflib.get_close_matches(name, [n for n, _ in names], n=1, cutoff=0.85)
    if matches:
        for h_name, h_id in names:
            if h_name == matches[0]:
                return h_id
    return None
