"""PoE-only kill mode: close everything non-essential, reopen it on quit.

When Steam Path of Exile is detected the tray calls :func:`engage`, which
SIGTERMs every user-owned process outside the protected spine and SIGKILLs
the survivors. Killed apps that are safely relaunchable (browsers, chat,
music, editors — matched by :data:`DEFAULT_KILL_LIST`) are recorded and
reopened by :func:`restore` when PoE quits; everything else stays closed
until the user reopens it. There is no freezing: a killed process frees its
RAM, a stopped one would not.

Protected spine (killing any of these kills the game, the desktop, or the
tray itself): the tray and its feeds, the game and its whole launch stack,
the display/session the game renders on, the sound path, input/secrets, and
the portals the client may call into. New processes spawned mid-boost are
unaffected, so a fresh terminal always works.

Everything is best-effort and never raises: a dead PID between the `ps`
snapshot and the signal is normal (it already exited — the ideal outcome).
"""
from __future__ import annotations

import os
import re
import signal as _signal
import subprocess
import time
from dataclasses import dataclass, field

# Substrings (lowercase) that always protect a process.
PROTECTED_SUBSTRINGS = frozenset(
    {
        # The tray and the broadcast it owns.
        "meycrucifix",
        "meywallpaper",
        "hidamari",
        "ffmpeg",
        "vlc",
        "rtsp",
        # The game and its whole launch stack.
        "steam",
        "pathofexile",
        "proton",
        "wine",
        "pressure-vessel",
        "reaper",
        "soldier",
        "steamrt",
        # The display and session the game renders on.
        "xorg",
        "xwayland",
        "mutter",
        "gnome-shell",
        "gnome-session",
        "gdm",
        "systemd",
        "dbus",
        "udev",
        # Sound path (killing it kills game audio) and input/secrets.
        "pipewire",
        "pulseaudio",
        "wireplumber",
        "ibus",
        "keyring",
        # Portals the client may call into.
        "xdg-desktop-portal",
        "xdg-document-portal",
        "xdg-permission-store",
    }
)

# Heavy, safely relaunchable RAM hogs. Killed on engage, reopened by
# basename on restore (browsers restore their own sessions).
DEFAULT_KILL_LIST = (
    "firefox",
    "chrome",
    "chromium",
    "brave",
    "discord",
    "vesktop",
    "slack",
    "telegram",
    "spotify",
    "thunderbird",
    "code",
)


@dataclass
class KilledApp:
    name: str
    relaunch: tuple[str, ...]


@dataclass
class PerfSnapshot:
    """What `engage` killed that should be reopened by `restore`."""

    killed: tuple[KilledApp, ...] = ()
    started: float = 0.0


def exe_token(args: str) -> str:
    """First argv token's basename, lowercase (``/usr/lib/firefox/firefox``)."""
    first = (args or "").strip().split(None, 1)
    if not first:
        return ""
    return first[0].rsplit("/", 1)[-1].rsplit("\\", 1)[-1].lower()


def _matches_any(haystack: str, needles: tuple[str, ...] | list[str]) -> str | None:
    for needle in needles:
        token = str(needle or "").strip().lower()
        if token and token in haystack:
            return token
    return None


def _kill_match(args: str, kills: tuple[str, ...] | list[str]) -> str | None:
    """Match a kill-list token on exe/segment boundaries, not substrings.

    `brave` hits `brave` and `brave-browser-stable` but not
    `mcp-server-brave-search`; `edge` never hits `knowledge`.
    """
    low = (args or "").lower().replace("\\", "/")
    exe = exe_token(args)
    for raw in kills:
        token = str(raw or "").strip().lower()
        if not token:
            continue
        if exe == token or bool(re.match(r"^" + re.escape(token) + r"[-_.]", exe)):
            return token
        if re.search(
            r"(?:^|[/\s\"'=.])" + re.escape(token) + r"(?:[-_\s\"']|$)", low
        ):
            return token
    return None


# First tokens that are launch wrappers, never a relaunch target: the real
# app is the `/path/with-the-app-name` token later in the line (e.g. bash
# wrapping `brave-browser-stable`).
_WRAPPER_TOKENS = frozenset({"bash", "sh", "dash", "python", "python3", "env"})


def _relaunch_argv(args: str, kill_list: tuple[str, ...] | list[str]) -> tuple[str, ...]:
    """Best-effort relaunch for a killed hog, or () when not relaunchable.

    `/bin/bash /usr/bin/brave-browser-stable ...` comes back as
    `brave-browser-stable`, never bare `bash`. Terminals, shells,
    multiplexers, the agent and its helpers have no safe relaunch — they
    stay closed until the user reopens them.
    """
    text = (args or "").strip()
    if not text:
        return ()
    kills = tuple(kill_list or ())
    for token in text.split():
        clean = token.strip("\"'")
        clean = clean.rsplit("=", 1)[-1]
        if not clean:
            continue
        match = _kill_match(clean, kills)
        if not match:
            continue
        if "/" in clean or "\\" in clean:
            base = clean.rsplit("/", 1)[-1].rsplit("\\", 1)[-1]
        else:
            base = clean
        # Browser child processes (renderers, GPU, crash handlers) respawn
        # with the main binary — reopening them standalone is pointless.
        low_base = base.lower()
        if " --type=" in text.lower() and low_base != match:
            continue
        if any(tag in low_base for tag in ("crashpad", "zygote", "handler")):
            continue
        if "/" in clean or "\\" in clean:
            return (base,)
        return (match,)
    first = exe_token(text)
    if (
        first
        and first not in _WRAPPER_TOKENS
        and _kill_match(first, kills)
        and not any(tag in first for tag in ("crashpad", "zygote", "handler"))
    ):
        return (first,)
    return ()


def _uid_of(pid: int) -> int | None:
    """Owner UID of a process, or None when it is already gone."""
    try:
        return os.stat("/proc/%d" % int(pid)).st_uid
    except (OSError, TypeError, ValueError):
        return None


def is_protected(
    args: str,
    pid: int,
    self_pid: int,
    game_pids: set[int],
    ancestors: set[int],
    extra_keep: tuple[str, ...] | list[str] = (),
) -> bool:
    """True when the process is spine and must never be killed."""
    if pid <= 1 or pid == self_pid:
        return True
    if pid in game_pids or pid in ancestors:
        return True
    text = (args or "").strip()
    if not text:
        return True
    if text.startswith("["):
        return True  # kernel thread: `[kworker/0:1]`
    low = text.lower()
    if any(fragment in low for fragment in PROTECTED_SUBSTRINGS):
        return True
    keep_hit = _matches_any(low, tuple(extra_keep or ()))
    return keep_hit is not None


def _game_ancestors(
    processes: list, game_pids: set[int]
) -> set[int]:
    """Every ancestor PID of the game PIDs (Steam/reaper/container chain)."""
    by_pid = {int(p.pid): int(p.ppid) for p in processes}
    ancestors: set[int] = set()
    for pid in game_pids:
        parent = by_pid.get(int(pid), 0)
        hops = 0
        while parent and parent not in ancestors and hops < 64:
            ancestors.add(parent)
            if parent == 1:
                break
            parent = by_pid.get(parent, 0)
            hops += 1
    return ancestors


def classify(
    processes: list,
    self_pid: int,
    game_pids: set[int] | list[int] | tuple[int, ...] = (),
    kill_list: tuple[str, ...] | list[str] = DEFAULT_KILL_LIST,
    extra_keep: tuple[str, ...] | list[str] = (),
    uid_of=None,
    self_uid: int | None = None,
) -> list:
    """Every non-spine process owned by us: the kill set. No signalling."""
    wanted = {int(pid) for pid in (game_pids or ()) if int(pid) > 1}
    ancestors = _game_ancestors(list(processes), wanted)
    keep = tuple(extra_keep or ())
    me = int(self_uid if self_uid is not None else os.geteuid())
    resolve_uid = uid_of or _uid_of
    doomed: list = []
    for process in processes:
        pid = int(process.pid)
        args = str(process.args or "")
        if is_protected(args, pid, int(self_pid), wanted, ancestors, keep):
            continue
        try:
            owner = resolve_uid(pid)
        except (OSError, TypeError, ValueError):
            continue
        if owner is None or int(owner) != me:
            continue
        doomed.append(process)
    return doomed


def engage(
    processes: list,
    self_pid: int | None = None,
    game_pids: set[int] | list[int] | tuple[int, ...] = (),
    kill_list: tuple[str, ...] | list[str] = DEFAULT_KILL_LIST,
    extra_keep: tuple[str, ...] | list[str] = (),
    kill_func=None,
    term_wait: float = 2.0,
    sleep_func=time.sleep,
    uid_of=None,
    self_uid: int | None = None,
) -> PerfSnapshot:
    """TERM everything non-spine, KILL the survivors. Never raises.

    Only processes matching the relaunchable set are recorded; the rest
    stay closed until the user reopens them.
    """
    me = int(self_pid if self_pid is not None else os.getpid())
    kills = tuple(kill_list or ())
    doomed = classify(
        processes, me, game_pids, kills, extra_keep,
        uid_of=uid_of, self_uid=self_uid,
    )
    send = kill_func or os.kill
    for process in doomed:
        try:
            send(int(process.pid), _signal.SIGTERM)
        except (ProcessLookupError, PermissionError, OSError):
            continue
    try:
        sleep_func(max(0.0, float(term_wait)))
    except (TypeError, ValueError):
        pass
    killed: list[KilledApp] = []
    by_token: dict[str, tuple[str, ...]] = {}
    for process in doomed:
        pid = int(process.pid)
        try:
            send(pid, 0)
        except (ProcessLookupError, OSError):
            pass  # already gone after TERM — ideal
        else:
            try:
                send(pid, _signal.SIGKILL)
            except (ProcessLookupError, PermissionError, OSError):
                continue
        relaunch = _relaunch_argv(str(process.args or ""), kills)
        if not relaunch:
            continue
        token = _kill_match(" ".join(relaunch), kills) or relaunch[0].lower()
        prev = by_token.get(token)
        # One reopen per app: prefer the most specific binary
        # (`brave-browser-stable` over a bare `brave` renderer).
        if prev is None or len(relaunch[0]) > len(prev[0]):
            by_token[token] = relaunch
    killed = [
        KilledApp(name=argv[0].lower(), relaunch=argv)
        for argv in by_token.values()
    ]
    return PerfSnapshot(killed=tuple(killed), started=time.time())


def restore(
    snapshot: PerfSnapshot | dict | None,
    kill_func=None,
    popen_func=None,
) -> dict:
    """Reopen the relaunchable killed apps. Never raises."""
    _ = kill_func
    if not snapshot:
        return {"relaunched": 0}
    if isinstance(snapshot, dict):
        killed_raw = tuple(snapshot.get("killed") or ())
        killed: list[KilledApp] = []
        for item in killed_raw:
            if isinstance(item, dict):
                name = str(item.get("name") or "app")
                relaunch = tuple(item.get("relaunch") or ())
            else:
                name = str(getattr(item, "name", "app"))
                relaunch = tuple(getattr(item, "relaunch", ()) or ())
            if relaunch:
                killed.append(KilledApp(name=name, relaunch=relaunch))
    else:
        killed = [app for app in snapshot.killed if app.relaunch]
    relaunched = 0
    launch = popen_func or (lambda argv: subprocess.Popen(
        list(argv),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        start_new_session=True,
    ))
    for app in killed:
        try:
            launch(tuple(app.relaunch))
            relaunched += 1
        except (OSError, TypeError, ValueError):
            continue
    return {"relaunched": relaunched}


def snapshot_to_dict(snapshot: PerfSnapshot) -> dict:
    """JSON-safe form for the crash-recovery file."""
    return {
        "killed": [
            {"name": app.name, "relaunch": list(app.relaunch)} for app in snapshot.killed
        ],
        "started": float(snapshot.started),
    }


def snapshot_from_dict(payload: dict) -> PerfSnapshot:
    killed = tuple(
        KilledApp(
            name=str(item.get("name") or "app"),
            relaunch=tuple(item.get("relaunch") or ()),
        )
        for item in (payload.get("killed") or ())
        if isinstance(item, dict) and item.get("relaunch")
    )
    return PerfSnapshot(
        killed=killed, started=float(payload.get("started") or 0.0)
    )


def snapshot_path(state_dir: str) -> str:
    """Crash-recovery file: written on engage, removed on clean restore."""
    return os.path.join(os.path.expanduser(state_dir), "poe-boost.json")


def save_snapshot_file(snapshot: PerfSnapshot, path: str) -> None:
    """Persist the boost so a killed tray can report on next start."""
    import json
    import tempfile

    try:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        fd, tmp = tempfile.mkstemp(
            dir=os.path.dirname(path), prefix=".poe-boost-"
        )
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                json.dump(snapshot_to_dict(snapshot), handle, indent=2)
                handle.write("\n")
            os.chmod(tmp, 0o600)
            os.replace(tmp, path)
        finally:
            if os.path.exists(tmp):
                os.unlink(tmp)
    except OSError:
        pass


def load_snapshot_file(path: str) -> PerfSnapshot | None:
    """Read a stale boost file (None when absent or corrupt)."""
    import json

    try:
        with open(path, encoding="utf-8") as handle:
            payload = json.load(handle)
    except (OSError, ValueError):
        return None
    if not isinstance(payload, dict):
        return None
    try:
        return snapshot_from_dict(payload)
    except (TypeError, ValueError):
        return None


def clear_snapshot_file(path: str) -> None:
    try:
        os.unlink(path)
    except FileNotFoundError:
        pass
    except OSError:
        pass


def unreopened_names(snapshot: PerfSnapshot | None) -> list[str]:
    """Relaunchable app names from a stale snapshot (recovery report)."""
    if not snapshot:
        return []
    return sorted({app.name for app in snapshot.killed if app.relaunch})
