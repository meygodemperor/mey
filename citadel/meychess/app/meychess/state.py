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
    # Comic-cover on a dark stage (MeyAvatar night style): near-black
    # backdrop, white cards as cut-outs, orange + white accents.
    "base": "#12100f",
    "panel": "#ffffff",
    "panel_hi": "#221b16",
    # Drop-shadow tone, derived from the accent by color theory rather than
    # picked neutral: same hue family as the accent (~22deg orange), low
    # saturation so it reads as grey, mid lightness so it separates from
    # the near-black ground. A monochromatic shadow of the palette.
    "line": "#816f65",
    "text": "#f2e9dc",
    "ink": "#1a0b0b",
    # board squares: white + orange. light squares take ink labels,
    # dark (orange) squares take white labels.
    "sq_light": "#ffffff",
    "sq_dark": "#ff4400",
    "dim": "#a89880",
    "accent": "#ff4400",
    "accent_soft": "#ff7a1a",
    "accent_ink": "#c23300",
    "on_accent": "#ffffff",
    "good": "#7bc96f",
    "warn": "#f2b705",
    "bad": "#ff0606",
    "white_sq": "#ffffff",
    "black_sq": "#1a0b0b",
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
