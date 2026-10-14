"""Crucify stream-detail rules (labor/day/session title canon).

Ported verbatim in spirit from start-stream's ``title_engine`` (the Crucify
app): the title format, the labor/day arithmetic and the session rule are
identical, but the local-file read is replaced by an explicit ``local``
argument so the engine stays pure and testable. The Pi server feeds ``local``
from Supabase ``stream_state`` instead of ``~/.config/stream-launcher``.

Canon:
    {topic} | {project} | L{labor}D{day}[#{session}] | {series}
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date

LABOR_START = date(2026, 7, 1)
LABOR_MONTHS = 6
SERIES_SUFFIX = "12 Labors of GodEmperor"

TITLE_RE = re.compile(
    r"^(?P<topic>.+?)\s*\|\s*"
    r"(?P<project>.+?)\s*\|\s*"
    r"L(?P<labor>\d+)D(?P<day>\d+)"
    r"(?:#(?P<session>\d+))?"
    r"\s*\|\s*"
    r"(?P<series>.+)$"
)


@dataclass(frozen=True)
class ParsedTitle:
    topic: str
    project: str
    labor: int
    day: int
    session: int | None
    series: str


@dataclass(frozen=True)
class LocalEntry:
    """Yesterday-equivalent state (from Supabase, not a local file)."""

    stream_date: str  # ISO date or ""
    session: int | None = None


@dataclass(frozen=True)
class StreamEntry:
    topic: str
    project: str
    labor: int
    day: int
    session: int | None


def parse_title(title: str) -> ParsedTitle | None:
    m = TITLE_RE.match(title.strip())
    if not m:
        return None
    return ParsedTitle(
        topic=m.group("topic").strip(),
        project=m.group("project").strip(),
        labor=int(m.group("labor")),
        day=int(m.group("day")),
        session=int(m.group("session")) if m.group("session") else None,
        series=m.group("series").strip(),
    )


def compute_labor_for_date(today: date | None = None) -> int:
    if today is None:
        today = date.today()
    return ((today - LABOR_START).days // (LABOR_MONTHS * 30)) + 1


def compute_day_for_date(today: date | None = None) -> int:
    if today is None:
        today = date.today()
    return (today - LABOR_START).days + 1


def _compute_session(today: date, local: LocalEntry) -> int | None:
    # Crucify rule: a second stream on the same calendar day bumps the
    # session; a new day resets it to None (first session is unnumbered).
    if local.stream_date == today.isoformat() and local.session is not None:
        return local.session + 1
    return None


def compute_next_entry(
    last_title: str | None,
    local: LocalEntry,
    today: date | None = None,
) -> StreamEntry:
    if today is None:
        today = date.today()

    labor = compute_labor_for_date(today)
    day = compute_day_for_date(today)

    topic = ""
    project = ""
    if last_title:
        parsed = parse_title(last_title)
        if parsed:
            topic = parsed.topic
            project = parsed.project

    session = _compute_session(today, local)
    if session == 0:
        session = None

    return StreamEntry(topic=topic, project=project, labor=labor, day=day, session=session)


def format_title(entry: StreamEntry, series: str = SERIES_SUFFIX) -> str:
    session = "" if entry.session is None else f"#{entry.session}"
    return f"{entry.topic} | {entry.project} | L{entry.labor}D{entry.day}{session} | {series}"


def extract_known_projects(titles: list[str]) -> list[str]:
    projects: list[str] = []
    seen: set[str] = set()
    for title in titles:
        parsed = parse_title(title)
        if parsed and parsed.project and parsed.project not in seen:
            projects.append(parsed.project)
            seen.add(parsed.project)
    return projects
