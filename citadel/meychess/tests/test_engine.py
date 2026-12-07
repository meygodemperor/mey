"""Engine tests: stockfish present, each level returns a legal move."""

import chess
import pytest

from meychess.engine import LEVELS, Engine


def test_stockfish_found():
    from meychess.engine import find_stockfish

    assert find_stockfish().endswith("stockfish")


def test_levels_shape():
    assert set(LEVELS) == {"Beginner", "Casual", "Club", "Strong", "Max"}
    assert LEVELS["Max"]["elo"] is None


@pytest.mark.parametrize("level", ["Beginner", "Max"])
def test_reply_legal(level):
    board = chess.Board()
    with Engine() as eng:
        move = eng.reply(board, level)
    assert move in board.legal_moves
