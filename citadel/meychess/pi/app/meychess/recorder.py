"""Local game archive — the truth the Pi owns. No Kivy imports allowed.

Every game and every move is written here FIRST, synchronously with the
move pipeline, and the game flow never waits on or breaks from the
network. `sync.SyncEngine` drains this archive to the shared Supabase
(the MeyGateway monolith) in the background; `synced_at` NULL marks a
queued row. Takeback-trimmed plies leave a `trims` marker so the flush
layer can delete them server-side too.
"""

from __future__ import annotations

import chess
import chess.pgn
import os
import sqlite3
import threading
import uuid
from datetime import datetime, timezone

ARCHIVE_PATH = os.path.join(
    os.path.expanduser("~"), ".config", "meychess", "archive.db")

_SCHEMA = """
create table if not exists games (
  id          text primary key,
  device      text not null default '',
  level       text not null default '',
  human_color text not null default 'w',
  status      text not null default 'ongoing',
  result      text,
  ply_count   integer not null default 0,
  takebacks   integer not null default 0,
  pgn         text,
  final_fen   text,
  started_at  text not null,
  ended_at    text,
  synced_at   text
);
create table if not exists moves (
  game_id   text not null,
  ply       integer not null,
  side      text not null,
  actor     text not null,
  san       text not null,
  uci       text not null,
  fen_after text not null,
  moved_at  text not null,
  synced_at text,
  primary key (game_id, ply)
);
create table if not exists trims (
  game_id   text primary key,
  above_ply integer not null,
  synced_at text
);
"""


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _side(board: chess.Board) -> str:
    """Side that just moved: the opposite of whoever is to move now."""
    return "b" if board.turn == chess.WHITE else "w"


def _pgn(board: chess.Board, human_color: bool) -> str:
    """Serialize the finished game — same headers as controller.to_pgn."""
    game = chess.pgn.Game.from_board(board)
    game.headers["Event"] = "MeyChess casual game"
    game.headers["White"] = "Human" if human_color == chess.WHITE else "MeyChess"
    game.headers["Black"] = "MeyChess" if human_color == chess.WHITE else "Human"
    return str(game)


class Recorder:
    """Event sink the controller calls. Writes every fact to local SQLite
    and NEVER raises into game flow: a disk or archive problem costs a
    row, never a move."""

    def __init__(self, path: str | None = None, device: str | None = None) -> None:
        self.path = path or ARCHIVE_PATH
        self.device = device or os.environ.get("MEYCHESS_DEVICE") or "chesspi"
        parent = os.path.dirname(self.path)
        if parent:
            os.makedirs(parent, exist_ok=True)
        self._lock = threading.Lock()
        self._db = sqlite3.connect(self.path, check_same_thread=False)
        self._db.row_factory = sqlite3.Row
        with self._lock:
            self._db.executescript(_SCHEMA)
            self._db.commit()
        # current game state
        self.game_id: str | None = None
        self.on_change = None  # SyncEngine nudges the flush loop from here
        self._human_color: bool = chess.WHITE
        self._level: str = "Casual"
        self._plies: int = 0
        self._open: bool = False

    def has_game(self, game_id: str) -> bool:
        with self._lock:
            row = self._db.execute(
                "select 1 from games where id = ?", (game_id,)).fetchone()
        return row is not None

    def resume(self, game_id: str, human_color: bool,
               level: str | None, plies: int) -> bool:
        """Continue an interrupted game's archive row after a restart.
        The row must exist (a stale session file with a wiped archive is
        discarded). Returns False when the row is gone."""
        try:
            with self._lock:
                row = self._db.execute(
                    "select 1 from games where id = ?", (game_id,)).fetchone()
                if row is None:
                    return False
                self.game_id = game_id
                self._human_color = human_color
                if level:
                    self._level = level
                self._plies = plies
                self._open = True
                return True
        except Exception:
            return False

    def close(self) -> None:
        with self._lock:
            self._db.close()

    # -- controller events ------------------------------------------------

    def on_new_game(self, human_color: bool, level: str | None) -> None:
        try:
            with self._lock:
                if self.game_id is not None and self._open:
                    self._abandon_locked()
                gid = f"gc-{uuid.uuid4()}"
                self._db.execute(
                    "insert into games (id, device, level, human_color,"
                    " status, started_at) values (?, ?, ?, ?, 'ongoing', ?)",
                    (gid, self.device, level or self._level,
                     "w" if human_color else "b", _now()))
                self._db.commit()
                self.game_id = gid
                self._human_color = human_color
                if level:
                    self._level = level
                self._plies = 0
                self._open = True
            self._fire()
        except Exception:
            pass

    def on_ply(self, board: chess.Board, move: chess.Move,
               san: str, actor: str) -> None:
        try:
            if self.game_id is None or not self._open:
                return
            with self._lock:
                self._db.execute(
                    "insert or replace into moves (game_id, ply, side, actor,"
                    " san, uci, fen_after, moved_at, synced_at)"
                    " values (?, ?, ?, ?, ?, ?, ?, ?, NULL)",
                    (self.game_id, board.ply(), _side(board), actor, san,
                     move.uci(), board.fen(), _now()))
                self._db.execute(
                    "update games set ply_count = ?, synced_at = NULL"
                    " where id = ?",
                    (board.ply(), self.game_id))
                self._plies = board.ply()
                self._db.commit()
            self._fire()
        except Exception:
            pass

    def on_takeback(self, board: chess.Board) -> None:
        """Plies past the new stack length are gone locally; if any of
        them had already been pushed, queue a trim for the flush layer."""
        try:
            if self.game_id is None:
                return
            keep = board.ply()
            with self._lock:
                pushed = self._db.execute(
                    "select count(*) from moves where game_id = ?"
                    " and ply > ? and synced_at is not null",
                    (self.game_id, keep)).fetchone()[0]
                self._db.execute(
                    "delete from moves where game_id = ? and ply > ?",
                    (self.game_id, keep))
                self._db.execute(
                    "update games set ply_count = ?, takebacks = takebacks + 1,"
                    " synced_at = NULL where id = ?",
                    (keep, self.game_id))
                if pushed:
                    self._db.execute(
                        "insert into trims (game_id, above_ply, synced_at)"
                        " values (?, ?, NULL)"
                        " on conflict(game_id) do update set"
                        " above_ply = max(above_ply, excluded.above_ply),"
                        " synced_at = NULL", (self.game_id, keep))
                self._plies = keep
                self._db.commit()
            self._fire()
        except Exception:
            pass

    def on_game_end(self, board: chess.Board, result: str | None) -> None:
        try:
            if self.game_id is None or not self._open:
                return
            with self._lock:
                self._db.execute(
                    "update games set status = 'finished', result = ?,"
                    " ply_count = ?, pgn = ?, final_fen = ?, ended_at = ?,"
                    " synced_at = NULL where id = ?",
                    (result, board.ply(), _pgn(board, self._human_color),
                     board.fen(), _now(), self.game_id))
                self._db.commit()
                self._open = False  # row complete; new_game just resets pointers
            self._fire()
        except Exception:
            pass

    def _abandon_locked(self) -> None:
        self._db.execute(
            "update games set status = 'abandoned', ply_count = ?, ended_at = ?"
            " where id = ? and status = 'ongoing'",
            (self._plies, _now(), self.game_id))
        self._open = False

    def _fire(self) -> None:
        cb = self.on_change
        if cb is None:
            return
        try:
            cb()
        except Exception:
            pass

    # -- sync plumbing (called by SyncEngine, any thread) -----------------

    def pending_games(self) -> list[dict]:
        with self._lock:
            rows = self._db.execute(
                "select id, device, level, human_color, status, result,"
                " ply_count, takebacks, pgn, final_fen, started_at, ended_at"
                " from games where synced_at is null").fetchall()
        return [dict(r) for r in rows]

    def pending_moves(self, limit: int) -> list[dict]:
        with self._lock:
            rows = self._db.execute(
                "select game_id, ply, side, actor, san, uci, fen_after, moved_at"
                " from moves where synced_at is null order by game_id, ply"
                " limit ?", (limit,)).fetchall()
        return [dict(r) for r in rows]

    def pending_trims(self) -> list[tuple[str, int]]:
        with self._lock:
            rows = self._db.execute(
                "select game_id, above_ply from trims"
                " where synced_at is null").fetchall()
        return [(r["game_id"], r["above_ply"]) for r in rows]

    def pending_count(self) -> int:
        with self._lock:
            n = 0
            for table in ("games", "moves", "trims"):
                n += self._db.execute(
                    f"select count(*) from {table}"
                    " where synced_at is null").fetchone()[0]
        return n

    def mark_games_synced(self, ids: list[str], at: str | None = None) -> None:
        ts = at or _now()
        with self._lock:
            self._db.executemany(
                "update games set synced_at = ? where id = ?",
                [(ts, i) for i in ids])
            self._db.commit()

    def mark_moves_synced(self, keys: list[tuple[str, int]],
                          at: str | None = None) -> None:
        ts = at or _now()
        with self._lock:
            self._db.executemany(
                "update moves set synced_at = ? where game_id = ? and ply = ?",
                [(ts, g, p) for g, p in keys])
            self._db.commit()

    def mark_trim_synced(self, game_id: str, at: str | None = None) -> None:
        ts = at or _now()
        with self._lock:
            self._db.execute(
                "update trims set synced_at = ? where game_id = ?",
                (ts, game_id))
            self._db.commit()
