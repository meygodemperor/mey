"""Unit tests for the Pi stream manager (fakes only — no network, no processes)."""

from __future__ import annotations

from meystream.protocol import Heartbeat
from meystream.server.manager import ManagerConfig, StreamManager


class FakeMtx:
    def __init__(self) -> None:
        self.ready_paths: set[str] = set()

    def path_ready(self, name: str) -> bool:
        return name in self.ready_paths

    def list_paths(self):  # pragma: no cover - unused in these tests
        raise NotImplementedError


class FakeSupa:
    def __init__(self) -> None:
        self.patches: list[dict] = []

    @property
    def configured(self) -> bool:
        return True

    def get_state(self):  # pragma: no cover - unused in these tests
        raise NotImplementedError

    def patch_state(self, patch: dict) -> None:
        self.patches.append(patch)


class FakeProc:
    def __init__(self) -> None:
        self.alive = True
        self.terminated = False

    def poll(self):
        return None if self.alive else 0

    def terminate(self) -> None:
        self.terminated = True
        self.alive = False

    def wait(self, timeout=None) -> int:
        return 0

    def kill(self) -> None:  # pragma: no cover - terminate always lands here
        self.alive = False


class Clock:
    def __init__(self) -> None:
        self.t = 1_000_000.0

    def __call__(self) -> float:
        return self.t

    def advance(self, s: float) -> None:
        self.t += s


def make():
    clock, mtx, supa = Clock(), FakeMtx(), FakeSupa()
    spawned: list[list[str]] = []
    procs: list[FakeProc] = []

    def spawn(cmd: list[str]):
        spawned.append(cmd)
        proc = FakeProc()
        procs.append(proc)
        return proc  # type: ignore[return-value]

    mgr = StreamManager(
        ManagerConfig(twitch_key="KEY", tick_s=0.01),
        mtx,  # type: ignore[arg-type]
        supa,  # type: ignore[arg-type]
        clock=clock,
        spawn=spawn,  # type: ignore[arg-type]
        current_title=lambda: "T",
    )
    return mgr, clock, mtx, supa, spawned, procs


def hb():
    return Heartbeat(client_id="laptop", ts="2026-10-10T00:00:00+02:00", caps={}).wire()


def test_first_heartbeat_gets_go_live():
    mgr, *_ = make()
    reply = mgr.handle_heartbeat(hb())
    assert reply["type"] == "go_live"
    assert reply["whip_url"].endswith("/live/whip")
    assert reply["title"] == "T"
    assert mgr.handle_heartbeat(hb())["type"] == "ok"


def test_live_ready_stops_fallback_and_reports_laptop():
    mgr, _clock, mtx, supa, spawned, procs = make()
    mgr.tick()  # nothing live → fallback starts (key configured)
    assert len(spawned) == 1 and "testsrc2" in " ".join(spawned[0])
    mtx.ready_paths.add("live")
    mgr.tick()
    assert procs[0].terminated
    assert supa.patches[-1]["live"] is True
    assert supa.patches[-1]["source"] == "laptop"


def test_live_gone_restarts_fallback_after_timeout():
    mgr, clock, mtx, supa, spawned, _procs = make()
    mtx.ready_paths.add("live")
    mgr.handle_heartbeat(hb())
    mgr.tick()
    assert supa.patches[-1]["live"] is True
    mtx.ready_paths.clear()
    clock.advance(30)
    mgr.tick()  # within timeout: no fallback yet (heartbeat fresh)
    assert len(spawned) == 0
    clock.advance(60)
    mgr.tick()  # past 66s: fallback back, presence dark
    assert len(spawned) == 1
    last = supa.patches[-1]
    assert last["live"] is False and last["source"] == "none"


def test_no_twitch_key_stays_dark():
    mgr, clock, _mtx, _supa, spawned, _procs = make()
    mgr.config.twitch_key = ""
    mgr.tick()
    clock.advance(120)
    mgr.tick()
    assert spawned == []
