"""Parity tests: meystream.title must match the Crucify app's title_engine."""

from __future__ import annotations

import sys
from datetime import date, timedelta
from pathlib import Path

import pytest

sys.path.insert(0, str(Path("/home/annekin/workspace/start-stream/src")))

from start_stream import config as orig_config
from start_stream import title_engine as orig

from meystream import protocol, title


def test_labor_day_vectors():
    assert (title.compute_labor_for_date(date(2026, 7, 1)), title.compute_day_for_date(date(2026, 7, 1))) == (1, 1)
    assert (title.compute_labor_for_date(date(2026, 12, 27)), title.compute_day_for_date(date(2026, 12, 27))) == (1, 180)
    assert (title.compute_labor_for_date(date(2026, 12, 28)), title.compute_day_for_date(date(2026, 12, 28))) == (2, 181)
    assert (title.compute_labor_for_date(date(2027, 1, 1)), title.compute_day_for_date(date(2027, 1, 1))) == (2, 185)


def test_differential_sweep():
    day = date(2026, 7, 1)
    checked = 0
    while day <= date(2027, 12, 31):
        assert title.compute_labor_for_date(day) == orig.compute_labor_for_date(day)
        assert title.compute_day_for_date(day) == orig.compute_day_for_date(day)
        assert title.compute_labor_for_date(day) == orig_config.compute_labor(day)
        assert title.compute_day_for_date(day) == orig_config.compute_day(day)
        day += timedelta(days=7)
        checked += 1
    assert checked > 70


def test_parse_parity_and_format_roundtrip():
    samples = [
        "Awakening | MeyStream | L1D102 | 12 Labors of GodEmperor",
        "Forge of Will | MeyCult | L2D181#2 | 12 Labors of GodEmperor",
        "  Ship It or Die|Samsara Sprint|L1D1|12 Labors of GodEmperor  ",
        "not a title",
        "",
    ]
    for s in samples:
        o = orig.parse_title(s)
        n = title.parse_title(s)
        if o is None:
            assert n is None
        else:
            assert n is not None
            assert (n.topic, n.project, n.labor, n.day, n.session, n.series) == (
                o["topic"], o["project"], o["labor"], o["day"], o["session"], o["series"],
            )
            entry = title.StreamEntry(topic=n.topic, project=n.project, labor=n.labor, day=n.day, session=n.session)
            assert title.parse_title(title.format_title(entry)) == n


def test_format_vectors():
    e = title.StreamEntry(topic="Awakening", project="MeyStream", labor=1, day=102, session=None)
    assert title.format_title(e) == "Awakening | MeyStream | L1D102 | 12 Labors of GodEmperor"
    e2 = title.StreamEntry(topic="Forge of Will", project="MeyCult", labor=2, day=181, session=2)
    assert title.format_title(e2) == "Forge of Will | MeyCult | L2D181#2 | 12 Labors of GodEmperor"


def test_session_rule():
    today = date(2026, 10, 10)
    iso = today.isoformat()
    # Same-day second stream bumps the session.
    nxt = title.compute_next_entry("Awakening | MeyStream | L1D102 | 12 Labors of GodEmperor",
                                   title.LocalEntry(stream_date=iso, session=1), today)
    assert nxt.session == 2
    assert (nxt.topic, nxt.project, nxt.labor, nxt.day) == ("Awakening", "MeyStream", 1, 102)
    # New day resets to unnumbered.
    nxt2 = title.compute_next_entry("Awakening | MeyStream | L1D101#3 | 12 Labors of GodEmperor",
                                    title.LocalEntry(stream_date="2026-10-09", session=3), today)
    assert nxt2.session is None
    assert nxt2.day == 102
    # No local state at all.
    nxt3 = title.compute_next_entry(None, title.LocalEntry(stream_date=""), today)
    assert (nxt3.topic, nxt3.project, nxt3.session) == ("", "", None)


def test_known_projects_parity():
    titles = [
        "Awakening | MeyStream | L1D102 | 12 Labors of GodEmperor",
        "Forge of Will | MeyCult | L2D181#2 | 12 Labors of GodEmperor",
        "Awakening | MeyStream | L1D103 | 12 Labors of GodEmperor",
        "junk",
    ]
    assert title.extract_known_projects(titles) == orig.extract_known_projects(titles) == ["MeyStream", "MeyCult"]


def test_protocol_roundtrip():
    hb = protocol.Heartbeat(client_id="laptop", ts="2026-10-10T17:00:00+02:00", caps={"whip": True})
    assert protocol.parse_wire(hb.wire()) == hb
    gl = protocol.GoLive(whip_url="http://pi:8889/live/whip", cam_whip_url="http://pi:8889/cam/whip",
                         title="T", bearer="sekret")
    parsed = protocol.parse_wire(gl.wire())
    assert parsed == gl
    assert "sekret" in str(gl.wire())  # bearer travels LAN-only by design
    sd = protocol.StandDown(reason="fallback")
    assert protocol.parse_wire(sd.wire()) == sd
    with pytest.raises(ValueError):
        protocol.parse_wire({"type": "nope"})
