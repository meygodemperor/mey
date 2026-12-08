"""Game detection for automatic Twitch title/category switching.

Lutris (Flatpak on this laptop) stores its library in
`~/.var/app/net.lutris.Lutris/data/lutris/pga.db`; a native install uses
`~/.local/share/lutris/pga.db`. A running Lutris game shows up as a process
with `lutris:rungame/<slug>` in its argv, a `lutris-wrapper` carrying the game
name, and/or the game executable itself.

Steam games (Path of Exile, appid 238960) are detected separately: the game
executable `PathOfExile_x64Steam.exe` running under Proton is the evidence,
and the `PathOfExileSteam.exe` launcher (or a `steam ... 238960` launch line)
only counts while it still owns a live game descendant.

Battle.net games (StarCraft II and the other Blizzard titles) are detected
separately: only the game executable itself counts (for example
`SC2_x64.exe` for StarCraft II). The `Battle.net.exe` launcher alone never
counts, so an idle launcher sitting in the tray does not trigger the title
switch, the wallpaper pause or the closedown routine.

Stale launchers can survive for days (this machine had a Lutris one from
14 Nov), so a bare slug/appid match is not enough: a launcher only counts
when it has live descendants, and the watcher returns the PIDs it matched.
The tray keeps those PIDs and restores the title/category when they exit,
even if an old launcher is still sitting there.

A launcher-only match (no game executable seen) reports verified=False: a
launch phase is normal for minutes, but a launch that never produces a game
process must not hold the game open forever, so the tray can expire it.
Battle.net has no launcher-only phase: launcher-only is never reported.
"""
from __future__ import annotations

import os
import re
import sqlite3
import subprocess
from collections import defaultdict
from dataclasses import dataclass

DB_CANDIDATES = (
    "~/.var/app/net.lutris.Lutris/data/lutris/pga.db",
    "~/.local/share/lutris/pga.db",
)

_ROMAN = {
    "i": "1",
    "ii": "2",
    "iii": "3",
    "iv": "4",
    "v": "5",
    "vi": "6",
    "vii": "7",
    "viii": "8",
    "ix": "9",
    "x": "10",
}

_DIAGNOSTIC = {
    "awk", "bash", "cat", "echo", "find", "grep", "head", "less", "ls",
    "pgrep", "printf", "ps", "sed", "sh", "ssh", "tail", "zsh",
}


@dataclass(frozen=True)
class LutrisGame:
    id: int
    name: str
    slug: str
    directory: str = ""
    executable: str = ""
    runner: str = ""


@dataclass(frozen=True)
class SteamGame:
    """A Steam game matched by executable, not by library row."""

    id: int
    name: str
    slug: str
    directory: str = ""
    executable: str = ""
    runner: str = "steam"


@dataclass(frozen=True)
class BattleNetGame:
    """A Battle.net game matched by executable, not by launcher."""

    id: int
    name: str
    slug: str
    directory: str = ""
    executable: str = ""
    runner: str = "battlenet"


# Known Battle.net game binaries (lowercase for matching). The launcher
# (`Battle.net.exe`, `Battle.net Launcher.exe`, `Agent.exe`) is deliberately
# absent: an idle launcher must never count as a running game.
BATTLE_NET_GAMES: tuple[BattleNetGame, ...] = (
    BattleNetGame(id=910001, name="StarCraft II", slug="starcraft-ii", executable="SC2_x64.exe"),
    BattleNetGame(id=910002, name="World of Warcraft", slug="world-of-warcraft", executable="Wow.exe"),
    BattleNetGame(id=910003, name="Diablo III", slug="diablo-iii", executable="Diablo III.exe"),
    BattleNetGame(id=910004, name="Diablo II: Resurrected", slug="diablo-ii-resurrected", executable="D2R.exe"),
    BattleNetGame(id=910005, name="Diablo IV", slug="diablo-iv", executable="Diablo IV.exe"),
    BattleNetGame(id=910006, name="Overwatch 2", slug="overwatch-2", executable="Overwatch.exe"),
    BattleNetGame(id=910007, name="Hearthstone", slug="hearthstone", executable="Hearthstone.exe"),
    BattleNetGame(
        id=910008,
        name="Heroes of the Storm",
        slug="heroes-of-the-storm",
        executable="HeroesOfTheStorm_x64.exe",
    ),
    BattleNetGame(
        id=910009,
        name="Warcraft III: Reforged",
        slug="warcraft-iii-reforged",
        executable="Warcraft III.exe",
    ),
    BattleNetGame(
        id=910010,
        name="StarCraft: Remastered",
        slug="starcraft-remastered",
        executable="StarCraft.exe",
    ),
)

# Every game binary that counts as evidence, lowercase. Aliases cover the
# 32-bit builds, the space/no-space spellings and the SC2 switcher, which
# only ever runs as part of a game launch (never as an idle launcher).
_BATTLE_NET_ALIASES: dict[str, str] = {
    "sc2_x64.exe": "starcraft-ii",
    "sc2.exe": "starcraft-ii",
    "starcraft ii.exe": "starcraft-ii",
    "sc2switcher_x64.exe": "starcraft-ii",
    "sc2switcher.exe": "starcraft-ii",
    "wow.exe": "world-of-warcraft",
    "wow-64.exe": "world-of-warcraft",
    "wowclassic.exe": "world-of-warcraft",
    "diablo iii.exe": "diablo-iii",
    "diablo iii64.exe": "diablo-iii",
    "d2r.exe": "diablo-ii-resurrected",
    "diablo iv.exe": "diablo-iv",
    "diabloiv.exe": "diablo-iv",
    "overwatch.exe": "overwatch-2",
    "hearthstone.exe": "hearthstone",
    "heroesofthestorm_x64.exe": "heroes-of-the-storm",
    "heroesofthestorm.exe": "heroes-of-the-storm",
    "heroes of the storm.exe": "heroes-of-the-storm",
    "warcraft iii.exe": "warcraft-iii-reforged",
    "war3.exe": "warcraft-iii-reforged",
    "starcraft.exe": "starcraft-remastered",
}

_BATTLE_NET_BY_SLUG: dict[str, BattleNetGame] = {
    game.slug: game for game in BATTLE_NET_GAMES
}

BATTLE_NET_EXES: dict[str, BattleNetGame] = {}
for _exe_lower, _slug in _BATTLE_NET_ALIASES.items():
    _catalog = _BATTLE_NET_BY_SLUG.get(_slug)
    if _catalog is not None:
        BATTLE_NET_EXES[_exe_lower] = _catalog


# Path of Exile on Steam (appid 238960). The game binary is the evidence;
# the plain launcher exits or idles while the game runs.
POE_APP_ID = 238960
POE_NAME = "Path of Exile"
POE_SLUG = "path-of-exile"
POE_GAME_EXE = "PathOfExile_x64Steam.exe"
POE_GAME_EXES = ("pathofexile_x64steam.exe", "pathofexile_x64.exe")
POE_LAUNCHER_EXES = ("pathofexilesteam.exe",)
POE_GAME = SteamGame(
    id=POE_APP_ID,
    name=POE_NAME,
    slug=POE_SLUG,
    executable=POE_GAME_EXE,
    runner="steam",
)


def is_poe_game(game: object) -> bool:
    """True for the Steam Path of Exile entry (PoE-only boost gates on this)."""
    slug = str(getattr(game, "slug", "") or "").lower()
    if slug == POE_SLUG:
        return True
    try:
        return int(getattr(game, "id", 0) or 0) == POE_APP_ID
    except (TypeError, ValueError):
        return False


@dataclass(frozen=True)
class ProcessInfo:
    pid: int
    ppid: int
    args: str


@dataclass(frozen=True)
class DetectedGame:
    """The running game plus every PID that proves it is still alive.

    `verified` is False when only a launcher tree was seen (no game
    executable yet). A launcher phase is normal for minutes, but a launch
    that never produces a game process must not hold the game open forever.
    """

    game: LutrisGame | SteamGame | BattleNetGame
    pids: tuple[int, ...]
    verified: bool = True


def normalize_game_name(name: str) -> str:
    """A comparison key: punctuation-insensitive and Roman/Arabic tolerant.

    Twitch calls the second Graveyard Keeper "Graveyard Keeper II" while the
    Lutris library calls it "Graveyard Keeper 2"; both normalize to the same
    key. Only a trailing numeral is converted, so "I Am Fish" is untouched.
    """
    text = str(name or "").strip().lower().replace("&", " and ")
    text = re.sub(r"[^a-z0-9]+", " ", text).strip()
    words = text.split()
    if words and words[-1] in _ROMAN:
        words[-1] = _ROMAN[words[-1]]
    return " ".join(words)


def format_game_name(name: str) -> str:
    """The display name used in the stream title.

    Preserve intentional mixed case ("DOOM Eternal"), but clean an all-caps or
    all-lowercase library name and drop trademark marks.
    """
    text = str(name or "").replace("™", "").replace("®", "")
    text = re.sub(r"\s+", " ", text).strip()
    if text and (text.isupper() or text.islower()):
        text = text.title()
    return text


def pick_twitch_game(results: list[dict], name: str) -> dict | None:
    """Choose the Twitch category whose name matches the Lutris name."""
    target = normalize_game_name(name)
    if not target:
        return None
    for item in results:
        if normalize_game_name(str(item.get("name") or "")) == target:
            return item
    return None


def read_lutris_games(path: str) -> list[LutrisGame]:
    if not path or not os.path.isfile(path):
        return []
    con = None
    try:
        con = sqlite3.connect("file:" + path + "?mode=ro", uri=True, timeout=2)
        con.row_factory = sqlite3.Row
        columns = {str(row[1]) for row in con.execute("PRAGMA table_info(games)")}
        if not {"id", "name", "slug"} <= columns:
            return []
        selected = ["id", "name", "slug"]
        for optional in ("directory", "executable", "runner"):
            if optional in columns:
                selected.append(optional)
        rows = con.execute("SELECT %s FROM games" % ", ".join(selected)).fetchall()
    except sqlite3.Error:
        return []
    finally:
        if con is not None:
            con.close()

    games: list[LutrisGame] = []
    for row in rows:
        slug = str(row["slug"] or "").strip()
        name = str(row["name"] or "").strip()
        if not slug or not name:
            continue
        games.append(
            LutrisGame(
                id=int(row["id"]),
                name=name,
                slug=slug,
                directory=str(row["directory"] or ""),
                executable=str(row["executable"] or ""),
                runner=str(row["runner"] or ""),
            )
        )
    return games


def _has_lutris_launcher(line: str) -> bool:
    # `lutris:rungame/...` alone can appear in a grep/echo command; require a
    # real Lutris executable token before treating it as a running game.
    return bool(re.search(r"(?:^|[\s/])lutris(?:[\s/]|$)", line, re.IGNORECASE))


def _is_diagnostic(line: str) -> bool:
    first = line.lstrip().split(None, 1)[0].rsplit("/", 1)[-1].lower()
    return first in _DIAGNOSTIC


def _descendants(processes: list[ProcessInfo]) -> dict[int, list[int]]:
    children: dict[int, list[int]] = defaultdict(list)
    for process in processes:
        if process.pid != process.ppid:
            children[process.ppid].append(process.pid)
    return children


def _has_descendant_in(pid: int, children: dict[int, list[int]], targets: set[int]) -> bool:
    """True when a process tree contains one of the matched game processes."""
    if not targets:
        return False
    stack = list(children.get(pid, []))
    seen: set[int] = set()
    while stack:
        child = stack.pop()
        if child in seen:
            continue
        seen.add(child)
        if child in targets:
            return True
        stack.extend(children.get(child, []))
    return False


def detect_lutris_game(
    processes: list[ProcessInfo], games: list[LutrisGame]
) -> DetectedGame | None:
    """Match a Lutris game from a `ps` snapshot, with the PIDs to watch."""
    by_slug = {game.slug.lower(): game for game in games if game.slug}
    by_id = {str(game.id): game for game in games}
    children = _descendants(processes)
    matches: dict[str, set[int]] = defaultdict(set)
    evidence: dict[str, set[int]] = defaultdict(set)
    launchers: dict[str, set[int]] = defaultdict(set)

    # 1. The game executable. Require a path separator before the basename so
    #    a `grep GraveyardKeeper2.exe` diagnostic cannot match it.
    for process in processes:
        if _is_diagnostic(process.args):
            continue
        for game in games:
            base = os.path.basename((game.executable or "").replace("\\", "/")).lower()
            if len(base) < 5:
                continue
            if re.search(r"(?:^|[\\/])" + re.escape(base) + r"(?:$|\s)", process.args, re.I):
                matches[game.slug].add(process.pid)
                evidence[game.slug].add(process.pid)

    # 2. Lutris' wrapper carries the display name.
    for process in processes:
        if "lutris-wrapper" not in process.args.lower():
            continue
        for game in games:
            if game.name and game.name.lower() in process.args.lower():
                matches[game.slug].add(process.pid)
                evidence[game.slug].add(process.pid)

    # 3. The explicit launcher, but only while it still owns a descendant
    #    game/wrapper process. A stale launcher tree (bwrap -> python lutris
    #    with no game) does not count.
    for process in processes:
        match = re.search(r"lutris:rungame/([^\s'\"]+)", process.args, re.IGNORECASE)
        if match is None or not _has_lutris_launcher(process.args):
            continue
        token = match.group(1).rstrip("/").lower()
        game = by_slug.get(token) or by_id.get(token)
        if game is None:
            continue
        if not _has_descendant_in(process.pid, children, evidence.get(game.slug, set())):
            continue
        launchers[game.slug].add(process.pid)
        matches[game.slug].add(process.pid)

    if not matches:
        return None
    # If two games somehow match, prefer the one with the most live evidence.
    slug = max(matches, key=lambda value: len(matches[value]))
    game = by_slug.get(slug) or next((g for g in games if g.slug == slug), None)
    if game is None:
        return None
    # Launcher PIDs only confirm that the launch tree is live. They are not
    # used as the liveness signal: a Lutris launcher can linger for days after
    # the game has gone (the 14 Nov one did). Watch the wrapper/executable
    # processes instead, falling back to the launcher only when no game
    # process is visible at all.
    pids = evidence.get(slug) or launchers.get(slug) or matches.get(slug) or set()
    return DetectedGame(
        game=game, pids=tuple(sorted(pids)), verified=bool(evidence.get(slug))
    )


def _exe_match(args: str, exe_lower: str) -> bool:
    # Require a path separator (or string start) before the basename so a
    # `grep PathOfExile_x64Steam.exe` diagnostic cannot match it. Proton
    # renders Windows paths with backslashes; native wraps use slashes.
    return bool(
        re.search(r"(?:^|[\\/])" + re.escape(exe_lower) + r"(?:$|[\s\"'])", args.lower())
    )


def _is_poe_launcher_args(args: str) -> bool:
    """A Steam/Proton PoE launch line that is not the game binary itself."""
    low = (args or "").lower()
    if "238960" in low and re.search(
        r"(?:^|[\s/])steam(?:[\s/]|$)|rungameid|appid=238960", low
    ):
        return True  # reaper SteamLaunch AppId=238960, steam://rungameid/238960
    if "proton" in low and "path of exile" in low:
        return True  # proton wrapper around either PoE executable
    return any(_exe_match(args, exe) for exe in POE_LAUNCHER_EXES)


def detect_steam_poe(processes: list[ProcessInfo]) -> DetectedGame | None:
    """Match Steam Path of Exile from a `ps` snapshot, launcher phase included.

    Evidence is the game binary (`PathOfExile_x64Steam.exe`), falling back
    to `PathOfExile_x64.exe`. The launch tree (`reaper ... AppId=238960`,
    the `proton ... Path of Exile/...` wrapper, `PathOfExileSteam.exe`)
    counts while it is live — a first launch can sit in the launcher for
    minutes — but never alone: a launcher PID needs a live descendant in
    the tree or a launcherish parent, so a stale singleton or a stray
    `steam://rungameid/238960` echo never counts. Launcher-only matches
    report verified=False. Only the returned PIDs
    are used as the liveness signal; the reaper outlives the whole tree,
    so tracking stays stable across the launcher-to-game transition.
    """
    children = _descendants(processes)
    by_pid = {int(process.pid): int(process.ppid) for process in processes}
    game: set[int] = set()
    launchers: set[int] = set()
    for process in processes:
        if _is_diagnostic(process.args):
            continue
        if any(_exe_match(process.args, exe) for exe in POE_GAME_EXES):
            game.add(process.pid)
        elif _is_poe_launcher_args(process.args):
            launchers.add(process.pid)
    if not game and not launchers:
        return None
    tree = set(game) | set(launchers)
    live = set(game)
    for pid in launchers:
        if _has_descendant_in(pid, children, tree):
            live.add(pid)
        elif by_pid.get(pid, 0) in tree:
            live.add(pid)  # leaf of a live tree (launcher before game spawns)
    if not live:
        return None
    return DetectedGame(game=POE_GAME, pids=tuple(sorted(live)), verified=bool(game))


def detect_battlenet(processes: list[ProcessInfo]) -> DetectedGame | None:
    """Match a Battle.net game from a `ps` snapshot, game executable only.

    Evidence is the game binary itself (`SC2_x64.exe` for StarCraft II,
    `Wow.exe`, `Diablo IV.exe`, `Overwatch.exe`, ...). The Battle.net
    launcher (`Battle.net.exe`, `Agent.exe`) never counts, so an idle
    launcher sitting in the tray does not trigger the title switch, the
    wallpaper pause or the closedown routine. Matches are always
    verified=True: there is no launcher-only phase for Battle.net.
    """
    matches: dict[str, set[int]] = defaultdict(set)
    for process in processes:
        if _is_diagnostic(process.args):
            continue
        low_args = (process.args or "").lower()
        # Fast path: skip anything without a Windows executable token.
        if ".exe" not in low_args:
            continue
        for exe_lower, game in BATTLE_NET_EXES.items():
            if _exe_match(process.args, exe_lower):
                matches[game.slug].add(process.pid)
                break
    if not matches:
        return None
    # If two games somehow match, prefer the one with the most live evidence.
    slug = max(matches, key=lambda value: len(matches[value]))
    game = _BATTLE_NET_BY_SLUG.get(slug)
    if game is None:
        return None
    pids = matches.get(slug) or set()
    return DetectedGame(game=game, pids=tuple(sorted(pids)), verified=True)


def process_snapshot() -> list[ProcessInfo]:
    """One `ps` snapshot shared by every watcher (testable + single fork)."""
    try:
        result = subprocess.run(
            ["ps", "-eww", "-o", "pid=,ppid=,args="],
            capture_output=True,
            text=True,
            timeout=3,
        )
    except (OSError, subprocess.SubprocessError):
        return []
    processes: list[ProcessInfo] = []
    for line in result.stdout.splitlines():
        parts = line.strip().split(None, 2)
        if len(parts) < 3:
            continue
        try:
            pid, ppid = int(parts[0]), int(parts[1])
        except ValueError:
            continue
        processes.append(ProcessInfo(pid=pid, ppid=ppid, args=parts[2]))
    return processes


def pid_alive(pid: int) -> bool:
    """True when the PID still exists (other users count as alive)."""
    if pid <= 0:
        return False
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


class SteamWatcher:
    """Detect the Steam Path of Exile game from `ps` (no library needed)."""

    def __init__(self, enabled: bool = True) -> None:
        self.enabled = enabled

    @staticmethod
    def processes() -> list[ProcessInfo]:
        return process_snapshot()

    @staticmethod
    def pid_alive(pid: int) -> bool:
        return pid_alive(pid)

    def detect(self) -> DetectedGame | None:
        if not self.enabled:
            return None
        return detect_steam_poe(self.processes())


class BattleNetWatcher:
    """Detect a Battle.net game executable from `ps` (launcher never counts)."""

    def __init__(self, enabled: bool = True) -> None:
        self.enabled = enabled

    @staticmethod
    def processes() -> list[ProcessInfo]:
        return process_snapshot()

    @staticmethod
    def pid_alive(pid: int) -> bool:
        return pid_alive(pid)

    def detect(self) -> DetectedGame | None:
        if not self.enabled:
            return None
        return detect_battlenet(self.processes())


class LutrisWatcher:
    """Read the library lazily and detect the running game from `ps`."""

    def __init__(self, db_path: str = "", enabled: bool = True) -> None:
        self.db_path = db_path
        self.enabled = enabled
        self._source = ""
        self._mtime: float | None = None
        self._games: list[LutrisGame] = []

    def _resolve(self) -> str:
        if self.db_path:
            return os.path.expanduser(self.db_path)
        for candidate in DB_CANDIDATES:
            path = os.path.expanduser(candidate)
            if os.path.isfile(path):
                return path
        return ""

    def games(self) -> list[LutrisGame]:
        path = self._resolve()
        if not path:
            self._games = []
            self._source = ""
            return []
        try:
            mtime = os.path.getmtime(path)
        except OSError:
            mtime = None
        if path != self._source or mtime != self._mtime:
            found = read_lutris_games(path)
            # A locked database must not erase a good cached library.
            if found or not self._games:
                self._games = found
                self._source = path
                self._mtime = mtime
        return self._games

    @staticmethod
    def processes() -> list[ProcessInfo]:
        return process_snapshot()

    @staticmethod
    def pid_alive(pid: int) -> bool:
        return pid_alive(pid)

    def detect(self) -> DetectedGame | None:
        if not self.enabled:
            return None
        games = self.games()
        if not games:
            return None
        return detect_lutris_game(self.processes(), games)
