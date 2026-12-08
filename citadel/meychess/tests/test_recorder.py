"""Recorder tests: the local archive records games, moves and takebacks,
and never raises into game flow."""

import chess
import pytest

from meychess.controller import GameController
from meychess.recorder import Recorder


def _recorder(tmp_path) -> Recorder:
    return Recorder(path=str(tmp_path / "archive.db"), device="testpi")


def _wired(tmp_path) -> GameController:
    return GameController(recorder=_recorder(tmp_path))


def _all_plies(r: Recorder, gid: str) -> list[int]:
    return [row[0] for row in r._db.execute(
        "select ply from moves where game_id = ? order by ply", (gid,))]


def test_records_moves_and_finish(tmp_path):
    c = _wired(tmp_path)
    c.new_game(chess.WHITE, level="Club")
    c.propose(chess.F2, chess.F3)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("e7e5"))
    c.propose(chess.G2, chess.G4)
    c.commit()
    info = c.apply_engine_move(chess.Move.from_uci("d8h4"))
    assert info["san"] == "Qh4#"  # fool's mate, engine wins

    r = c.recorder
    games = r.pending_games()
    assert len(games) == 1
    g = games[0]
    assert g["status"] == "finished"
    assert g["result"] == "0-1"
    assert g["ply_count"] == 4
    assert g["level"] == "Club"
    assert g["human_color"] == "w"
    assert g["device"] == "testpi"
    assert g["final_fen"] and "Qh4#" in g["pgn"] and "0-1" in g["pgn"]

    moves = r.pending_moves(99)
    assert [m["san"] for m in moves] == ["f3", "e5", "g4", "Qh4#"]
    assert [m["actor"] for m in moves] == ["human", "engine", "human", "engine"]
    assert [m["side"] for m in moves] == ["w", "b", "w", "b"]
    assert [m["uci"] for m in moves] == ["f2f3", "e7e5", "g2g4", "d8h4"]


def test_new_game_abandons_previous(tmp_path):
    c = _wired(tmp_path)
    c.new_game(chess.WHITE, level="Casual")
    c.propose(chess.E2, chess.E4)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("e7e5"))
    c.new_game(chess.BLACK)  # no level: recorder keeps the last one

    games = c.recorder.pending_games()
    assert len(games) == 2
    abandoned = [g for g in games if g["status"] == "abandoned"]
    ongoing = [g for g in games if g["status"] == "ongoing"]
    assert len(abandoned) == 1 and len(ongoing) == 1
    assert abandoned[0]["ply_count"] == 2
    assert abandoned[0]["level"] == "Casual"
    assert ongoing[0]["human_color"] == "b"  # kept level, new color
    assert len(_all_plies(c.recorder, abandoned[0]["id"])) == 2


def test_finished_game_not_reabandoned(tmp_path):
    c = _wired(tmp_path)
    c.new_game(chess.WHITE, level="Casual")
    c.propose(chess.F2, chess.F3)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("e7e5"))
    c.propose(chess.G2, chess.G4)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("d8h4"))  # mate: row finished
    c.new_game(chess.WHITE)  # rematch

    games = c.recorder.pending_games()
    statuses = sorted(g["status"] for g in games)
    assert statuses == ["finished", "ongoing"]


def test_takeback_trims_and_counts(tmp_path):
    c = _wired(tmp_path)
    c.new_game(chess.WHITE, level="Casual")
    c.propose(chess.F2, chess.F3)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("e7e5"))
    c.propose(chess.G2, chess.G4)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("g8f6"))
    gid = c.recorder.game_id

    # simulate a full push, then take back the last full move
    c.recorder.mark_moves_synced([(gid, p) for p in (1, 2, 3, 4)])
    assert c.takeback_fullmove() is True

    r = c.recorder
    assert _all_plies(r, gid) == [1, 2]  # plies 3-4 gone locally
    assert r.pending_trims() == [(gid, 2)]  # flush layer must trim server too
    g = r.pending_games()[0]
    assert g["takebacks"] == 1 and g["ply_count"] == 2
    assert r.pending_moves(99) == []  # nothing new to push yet


def test_recorder_never_breaks_game_flow(tmp_path):
    c = _wired(tmp_path)
    c.new_game(chess.WHITE, level="Casual")
    c.recorder.close()  # archive gone mid-game: worst case on the Pi
    c.propose(chess.E2, chess.E4)
    c.commit()  # must not raise
    assert c.board.peek().uci() == "e2e4"
    assert c.history_sans() == ["e4"]


def test_synced_rows_leave_the_queue(tmp_path):
    c = _wired(tmp_path)
    c.new_game(chess.WHITE, level="Casual")
    c.propose(chess.E2, chess.E4)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("e7e5"))
    r = c.recorder
    gid = r.game_id
    assert r.pending_count() == 3
    r.mark_games_synced([gid])
    r.mark_moves_synced([(gid, 1), (gid, 2)])
    assert r.pending_count() == 0
    assert r.pending_games() == [] and r.pending_moves(99) == []
