"""Session persistence tests: the live game survives restarts, the archive
row continues instead of splitting, and takebacks leave rewind phrases."""

import os

import chess
import pytest

from meychess.controller import GameController
from meychess.recorder import Recorder
from meychess.session import load_current, restore_current, save_current


def _wired(tmp_path):
    r = Recorder(path=str(tmp_path / "archive.db"), device="testpi")
    return GameController(recorder=r), r


def _path(tmp_path) -> str:
    return str(tmp_path / "current.json")


def test_save_load_roundtrip_continues_archive(tmp_path):
    c, _r = _wired(tmp_path)
    c.new_game(chess.WHITE, level="Club")
    c.propose(chess.E2, chess.E4)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("e7e5"))
    save_current(c, "Club", _path(tmp_path))

    # "restart": brand-new controller + recorder on the same archive
    r2 = Recorder(path=str(tmp_path / "archive.db"), device="testpi")
    c2 = GameController(recorder=r2)
    state = load_current(_path(tmp_path))
    assert state is not None and state["level"] == "Club"
    assert restore_current(c2, state) is True
    assert r2.resume(state["game_id"], c2.human_color, state["level"],
                     len(state["uci"])) is True

    assert c2.board.fen() == c.board.fen()
    assert c2.board.ply() == 2 and c2.human_color == chess.WHITE

    # the archive row CONTINUES: new plies land in the same game
    c2.propose(chess.G1, chess.F3)
    c2.commit()
    moves = r2.pending_moves(99)
    assert len(moves) == 3
    assert all(m["game_id"] == state["game_id"] for m in moves)

    # and saving again reflects the continued game
    save_current(c2, "Club", _path(tmp_path))
    assert len(load_current(_path(tmp_path))["uci"]) == 3


def test_finished_game_never_restored(tmp_path):
    c, _r = _wired(tmp_path)
    c.new_game(chess.WHITE, level="Casual")
    c.propose(chess.F2, chess.F3)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("e7e5"))
    c.propose(chess.G2, chess.G4)
    c.commit()
    c.apply_engine_move(chess.Move.from_uci("d8h4"))  # fool's mate
    save_current(c, "Casual", _path(tmp_path))
    assert load_current(_path(tmp_path)) is None  # over=true -> fresh boot
    assert not os.path.exists(_path(tmp_path))


def test_corrupt_session_discarded(tmp_path):
    p = _path(tmp_path)
    with open(p, "w") as f:
        f.write('{"v":1,"game_id":null,"human_color":true,"level":"Casual",'
                '"uci":["e2e5"],"over":false}')  # illegal uci
    c, r = _wired(tmp_path)
    state = load_current(p)
    if state is not None:
        assert restore_current(c, state) is False


def test_absent_session_is_none(tmp_path):
    assert load_current(_path(tmp_path)) is None


def test_resume_unknown_game_fails_cleanly(tmp_path):
    _c, r = _wired(tmp_path)
    assert r.resume("gc-nope", chess.WHITE, None, 0) is False


def test_takeback_castling_phrase(tmp_path):
    c = GameController()
    for frm, to in [(chess.G1, chess.F3), (chess.G8, chess.F6),
                    (chess.F1, chess.E2), (chess.B8, chess.C6)]:
        c.board.push(chess.Move(frm, to))
    c.board.push(chess.Move.from_uci("e1g1"))  # white castles kingside
    assert c.takeback_fullmove() is True
    assert c.last_takeback == ["ALSO move the rook f1 → h1"]
    assert c.board.piece_at(chess.H1).piece_type == chess.ROOK


def test_takeback_en_passant_phrase(tmp_path):
    c = GameController()
    for uci in ("e2e4", "a7a6", "e4e5", "d7d5"):
        c.board.push_uci(uci)
    c.board.push_uci("e5d6")  # white takes en passant
    assert c.takeback_fullmove() is True
    assert c.last_takeback == ["ALSO put the pawn back on d5"]


def test_takeback_plain_move_no_phrase(tmp_path):
    c = GameController()
    c.board.push_uci("e2e4")
    assert c.takeback_fullmove() is True
    assert c.last_takeback is None
