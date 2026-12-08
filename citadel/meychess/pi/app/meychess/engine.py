"""Stockfish driver + difficulty ladder. No Kivy imports allowed here."""

from __future__ import annotations

import shutil

import chess
import chess.engine

LEVELS: dict[str, dict] = {
    # name -> UCI_Elo cap (None = full strength) + think time in seconds.
    "Beginner": {"elo": 1350, "movetime": 0.5},
    "Casual": {"elo": 1500, "movetime": 1.0},
    "Club": {"elo": 1800, "movetime": 1.5},
    "Strong": {"elo": 2200, "movetime": 2.5},
    "Max": {"elo": None, "movetime": 3.0},
}

ENGINE_PATHS = (
    "/usr/games/stockfish",  # Debian/Ubuntu apt layout
    "/usr/bin/stockfish",
)


def find_stockfish() -> str:
    for path in ENGINE_PATHS:
        if shutil.which(path) or path == shutil.which("stockfish"):
            return path
    found = shutil.which("stockfish")
    if found:
        return found
    raise FileNotFoundError(
        "stockfish not found — install it: sudo apt install stockfish"
    )


class Engine:
    """Thin wrapper around a Stockfish process.

    Usage:
        with Engine() as eng:
            move = eng.reply(board, "Casual")
    """

    def __init__(self, path: str | None = None) -> None:
        self.path = path or find_stockfish()
        self._engine: chess.engine.SimpleEngine | None = None

    def __enter__(self) -> "Engine":
        self._engine = chess.engine.SimpleEngine.popen_uci(self.path)
        # Leave a core free for the UI thread.
        try:
            self._engine.configure({"Threads": 3, "Hash": 64})
        except chess.engine.EngineError:
            pass
        return self

    def __exit__(self, *args) -> None:
        if self._engine is not None:
            try:
                self._engine.quit()
            except Exception:
                pass
            self._engine = None

    def reply(self, board: chess.Board, level: str) -> chess.Move:
        if level not in LEVELS:
            raise ValueError(f"unknown level {level!r} (want one of {sorted(LEVELS)})")
        if self._engine is None:
            raise RuntimeError("engine not started — use 'with Engine() as eng'")
        spec = LEVELS[level]
        options: dict = {}
        if spec["elo"] is not None:
            options = {"UCI_LimitStrength": True, "UCI_Elo": spec["elo"]}
        else:
            options = {"UCI_LimitStrength": False}
        result = self._engine.play(
            board, chess.engine.Limit(time=spec["movetime"]), options=options
        )
        if result.move is None:
            raise RuntimeError("engine returned no move")
        return result.move
