import re

PATTERNS: list[tuple[re.Pattern, str, dict | None]] = [
    (re.compile(r"\bKansas City Chiefs\b", re.I), "Kansas City Chiefs", {"sport": "nfl", "league": "NFL", "sub_type": "traditional"}),
    (re.compile(r"\bSan Francisco 49ers\b", re.I), "San Francisco 49ers", {"sport": "nfl", "league": "NFL", "sub_type": "traditional"}),
    (re.compile(r"\bDallas Cowboys\b", re.I), "Dallas Cowboys", {"sport": "nfl", "league": "NFL", "sub_type": "traditional"}),
    (re.compile(r"\bLos Angeles Lakers\b", re.I), "Los Angeles Lakers", {"sport": "nba", "league": "NBA", "sub_type": "traditional"}),
    (re.compile(r"\bBoston Celtics\b", re.I), "Boston Celtics", {"sport": "nba", "league": "NBA", "sub_type": "traditional"}),
    (re.compile(r"\bNew York Yankees\b", re.I), "New York Yankees", {"sport": "mlb", "league": "MLB", "sub_type": "traditional"}),
    (re.compile(r"\bReal Madrid\b", re.I), "Real Madrid", {"sport": "soccer", "league": "La Liga", "sub_type": "traditional"}),
    (re.compile(r"\bFC Barcelona\b|Barcelona\b", re.I), "FC Barcelona", {"sport": "soccer", "league": "La Liga", "sub_type": "traditional"}),
    (re.compile(r"\bManchester United\b", re.I), "Manchester United", {"sport": "soccer", "league": "Premier League", "sub_type": "traditional"}),
    (re.compile(r"\bManchester City\b", re.I), "Manchester City", {"sport": "soccer", "league": "Premier League", "sub_type": "traditional"}),
    (re.compile(r"\bLiverpool FC\b|Liverpool\b", re.I), "Liverpool FC", {"sport": "soccer", "league": "Premier League", "sub_type": "traditional"}),
    (re.compile(r"\bParis Saint-Germain\b|PSG\b", re.I), "Paris Saint-Germain", {"sport": "soccer", "league": "Ligue 1", "sub_type": "traditional"}),
    (re.compile(r"\bBayern Munich\b", re.I), "Bayern Munich", {"sport": "soccer", "league": "Bundesliga", "sub_type": "traditional"}),
    (re.compile(r"\bGolden State Warriors\b", re.I), "Golden State Warriors", {"sport": "nba", "league": "NBA", "sub_type": "traditional"}),
    (re.compile(r"\bNew England Patriots\b", re.I), "New England Patriots", {"sport": "nfl", "league": "NFL", "sub_type": "traditional"}),
    (re.compile(r"\bT1\b|T1 Esports\b", re.I), "T1", {"sport": "esports", "league": "LCK", "sub_type": "esports"}),
    (re.compile(r"\bFnatic\b", re.I), "Fnatic", {"sport": "esports", "league": "LEC", "sub_type": "esports"}),
    (re.compile(r"\bTeam Liquid\b", re.I), "Team Liquid", {"sport": "esports", "league": "LCS", "sub_type": "esports"}),
    (re.compile(r"\bCloud9\b|Cloud 9\b", re.I), "Cloud9", {"sport": "esports", "league": "LCS", "sub_type": "esports"}),
    (re.compile(r"\bG2 Esports\b|G2\b", re.I), "G2 Esports", {"sport": "esports", "league": "LEC", "sub_type": "esports"}),
]
