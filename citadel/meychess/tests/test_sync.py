"""Sync engine tests: push order, marking, failure keeps the queue."""

import time

import chess
import pytest

import meychess.sync as sync_mod
from meychess.controller import GameController
from meychess.recorder import Recorder
from meychess.sync import SyncEngine, load_config

CFG = {"url": "https://x.supabase.co", "key": "k", "user_id": "u-1"}


def _wired(tmp_path):
    r = Recorder(path=str(tmp_path / "archive.db"), device="testpi")
    c = GameController(recorder=r)
    return c, r


def _play_two(c):
    c.new_game(chess.WHITE, level="Casual")
    c.propose(chess.F2, chess.F3)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("e7e5"))


@pytest.fixture
def calls(monkeypatch):
    seen: list = []

    def fake(method, url, key, payload=None):
        seen.append((method, url, payload))

    monkeypatch.setattr(sync_mod, "_request", fake)
    return seen


def _engine(rec, batch=99):
    return SyncEngine(rec, config=dict(CFG), batch=batch)


def _kind(url: str) -> str:
    return url.rsplit("/", 1)[1].split("?")[0]


def test_load_config(tmp_path):
    p = tmp_path / "sync.env"
    p.write_text("# comment\nSUPABASE_URL=https://x.supabase.co/\n"
                 "SUPABASE_SERVICE_ROLE_KEY='sb_secret_k'\n"
                 "MEYCHESS_USER_ID=uuid\n")
    assert load_config(str(p)) == {
        "url": "https://x.supabase.co", "key": "sb_secret_k", "user_id": "uuid"}
    assert load_config(str(tmp_path / "nope.env")) is None
    partial = tmp_path / "partial.env"
    partial.write_text("SUPABASE_URL=https://x.supabase.co\n")
    assert load_config(str(partial)) is None  # incomplete = off


def test_flush_pushes_games_then_moves_and_marks(tmp_path, calls):
    c, r = _wired(tmp_path)
    _play_two(c)
    assert r.pending_count() == 3  # 1 game + 2 moves

    e = _engine(r)
    assert e.flush_once() is True
    assert r.pending_count() == 0

    assert [(m, _kind(u)) for m, u, _p in calls] == [
        ("POST", "meychess_games"), ("POST", "meychess_moves")]
    game_payload = calls[0][2]
    assert game_payload[0]["user_id"] == "u-1"  # stamped by the flush layer
    assert game_payload[0]["id"] == r.game_id
    assert game_payload[0]["status"] == "ongoing"
    move_payload = calls[1][2]
    assert [m["ply"] for m in move_payload] == [1, 2]
    assert all("user_id" not in m for m in move_payload)


def test_flush_failure_leaves_queue(tmp_path, monkeypatch):
    c, r = _wired(tmp_path)
    _play_two(c)

    def failing(method, url, key, payload=None):
        if url.endswith("meychess_moves"):
            raise OSError("no route to host")

    monkeypatch.setattr(sync_mod, "_request", failing)
    e = _engine(r)
    with pytest.raises(OSError):
        e.flush_once()
    # games landed (pushed + marked before moves failed); moves stay queued
    assert r.pending_games() == []
    assert len(r.pending_moves(99)) == 2
    assert e.state() == "red"


def test_trim_delete_precedes_repush(tmp_path, calls):
    c, r = _wired(tmp_path)
    c.new_game(chess.WHITE, level="Casual")
    c.propose(chess.F2, chess.F3)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("e7e5"))
    c.propose(chess.G2, chess.G4)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("g8f6"))
    gid = r.game_id
    r.mark_moves_synced([(gid, p) for p in (1, 2, 3, 4)])
    c.takeback_fullmove()  # server has plies 3-4 that no longer exist

    e = _engine(r)
    assert e.flush_once() is True
    assert [(m, _kind(u)) for m, u, _p in calls] == [
        ("DELETE", "meychess_moves"), ("POST", "meychess_games")]
    assert "ply=gt.2" in calls[0][1]
    assert r.pending_count() == 0


def test_moves_move_in_batches(tmp_path, calls):
    c, r = _wired(tmp_path)
    c.new_game(chess.WHITE, level="Casual")
    gid = r.game_id
    # 120 synthetic plies, straight into the archive
    with r._lock:
        r._db.executemany(
            "insert or replace into moves (game_id, ply, side, actor, san,"
            " uci, fen_after, moved_at, synced_at)"
            " values (?, ?, 'w', 'human', 'e4', 'e2e4', 'x', ?, NULL)",
            [(gid, p, f"2026-01-01T00:00:{p:02d}") for p in range(1, 121)])
        r._db.commit()
    r.mark_games_synced([])  # no-op; game row stays pending

    e = _engine(r, batch=99)
    assert e.flush_once() is True
    move_batches = [p for m, u, p in calls if _kind(u) == "meychess_moves"]
    assert len(move_batches) == 2
    assert len(move_batches[0]) == 99 and len(move_batches[1]) == 21
    assert r.pending_count() == 0


def test_state_off_without_config(tmp_path):
    c, r = _wired(tmp_path)
    _play_two(c)
    e = SyncEngine(r, config=load_config(str(tmp_path / "missing.env")))
    assert e.configured is False
    assert e.state() == "off"  # dot hidden
    e.start()  # no config: no thread, no crash
    assert e._thread is None


def test_game_row_requeued_on_later_updates(tmp_path, calls):
    c, r = _wired(tmp_path)
    _play_two(c)
    e = _engine(r)
    assert e.flush_once() is True
    assert r.pending_count() == 0
    # keep playing after the row was already pushed: it must re-queue
    c.propose(chess.G2, chess.G4)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("d8h4"))  # mate: row finished
    assert r.pending_games()[0]["status"] == "finished"
    assert r.pending_count() == 3  # re-queued game row + 2 new moves
    assert e.flush_once() is True
    game_posts = [p for m, u, p in calls if _kind(u) == "meychess_games"]
    assert len(game_posts) == 2
    assert game_posts[-1][0]["status"] == "finished"
    assert game_posts[-1][0]["ply_count"] == 4
    assert r.pending_count() == 0


def test_state_red_then_green(tmp_path, calls):
    c, r = _wired(tmp_path)
    _play_two(c)
    e = _engine(r)
    assert e.state() == "red"
    assert e.flush_once() is True
    assert e.state() == "green"


def test_thread_drains_queue(tmp_path, monkeypatch):
    calls_seen: list = []

    def fake(method, url, key, payload=None):
        calls_seen.append(url)

    monkeypatch.setattr(sync_mod, "_request", fake)
    c, r = _wired(tmp_path)
    _play_two(c)
    e = SyncEngine(r, config=dict(CFG), retry_s=0.05)
    e.start()
    try:
        for _ in range(150):
            time.sleep(0.02)
            if r.pending_count() == 0:
                break
    finally:
        e.stop()
    assert r.pending_count() == 0
    assert any(u.endswith("meychess_moves") for u in calls_seen)
