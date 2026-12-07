"""Shared game status: turn, check, and result derivation.

The single place screens read "what is happening" from.
Mirrors the meycrucifix tray's state.py pattern: derive() owns the
meaning, every consumer reads the same tuple.
"""

from __future__ import annotations

import enum


class GameStatus(str, enum.Enum):
    PLAYING = "playing"
    CHECK = "check"
    CHECKMATE = "checkmate"
    STALEMATE = "stalemate"
    DRAW = "draw"
    PROMOTION_PENDING = "promotion_pending"


COLORS = {
    "base": "#12100f",
    "panel": "#171311",
    "panel_hi": "#221b16",
    "line": "#2b2420",
    "text": "#f2e9dc",
    "ink": "#2b2420",
    # board squares (lichess brown): tiles take the color of the
    # square they name, like scattered pieces of a real board.
    "sq_light": "#f0d9b5",
    "sq_dark": "#b58863",
    "dim": "#a89880",
    "accent": "#ff6a00",
    "accent_soft": "#ff9a4d",
    "good": "#7bc96f",
    "warn": "#f2b705",
    "bad": "#ff0606",
    "white_sq": "#e8dcc8",
    "black_sq": "#7a5c3e",
}


def derive(board) -> tuple[GameStatus, str | None]:
    """Return (status, result_string) for a python-chess board.

    result_string is the PGN result ("1-0", "0-1", "1/2-1/2") when the
    game is over, else None.
    """
    outcome = board.outcome(claim_draw=True)
    if outcome is not None:
        if outcome.termination.name == "CHECKMATE":
            return GameStatus.CHECKMATE, outcome.result()
        if outcome.termination.name == "STALEMATE":
            return GameStatus.STALEMATE, outcome.result()
        return GameStatus.DRAW, outcome.result()
    if board.is_check():
        return GameStatus.CHECK, None
    return GameStatus.PLAYING, None
