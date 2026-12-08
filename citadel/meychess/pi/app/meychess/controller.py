"""Headless game flow for MeyChess. No Kivy imports allowed here.

The controller owns the board, the side the human plays, and the
tap-driven move pipeline:

    piece type -> (which piece, if ambiguous) -> destination (-> engine reply)

Every query the UI needs is a method; every answer comes from
python-chess, so illegal states are unrepresentable on screen.
"""

from __future__ import annotations

import chess

from .state import GameStatus, derive


# Picker order + display glyphs (DejaVu Sans covers U+2654-265F).
PIECE_TYPES: tuple[int, ...] = (
    chess.PAWN,
    chess.KNIGHT,
    chess.BISHOP,
    chess.ROOK,
    chess.QUEEN,
    chess.KING,
)

GLYPH = {
    chess.PAWN: "\u265f",
    chess.KNIGHT: "\u265e",
    chess.BISHOP: "\u265d",
    chess.ROOK: "\u265c",
    chess.QUEEN: "\u265b",
    chess.KING: "\u265a",
}

PIECE_NAME = {
    chess.PAWN: "Pawn",
    chess.KNIGHT: "Knight",
    chess.BISHOP: "Bishop",
    chess.ROOK: "Rook",
    chess.QUEEN: "Queen",
    chess.KING: "King",
}


class IllegalTap(Exception):
    """Raised when a tap cannot become a legal move."""


class GameController:
    def __init__(self, human_color: bool = chess.WHITE,
                 recorder=None) -> None:
        self.human_color = human_color
        self.board = chess.Board()
        self.pending: chess.Move | None = None  # confirmed-by-tap, awaiting commit
        self.last_reply: dict | None = None
        self.recorder = recorder  # local archive sink; None = record nothing
        self.on_session = None   # Ctx wires this: persist the live game
        self.last_takeback: list[str] | None = None  # physical-board rewinds

    def _session(self) -> None:
        cb = self.on_session
        if cb is None:
            return
        try:
            cb()
        except Exception:
            pass

    # -- setup ---------------------------------------------------------

    def new_game(self, human_color: bool = chess.WHITE,
                 level: str | None = None) -> None:
        self.human_color = human_color
        self.board.reset()
        self.pending = None
        self.last_reply = None
        if self.recorder is not None:
            self.recorder.on_new_game(self.human_color, level)
        self.last_takeback = None
        self._session()

    @property
    def human_turn(self) -> bool:
        return self.board.turn == self.human_color and not self.game_over

    @property
    def game_over(self) -> bool:
        return self.board.is_game_over(claim_draw=True)

    def status(self) -> tuple[GameStatus, str | None]:
        return derive(self.board)

    # -- tap pipeline --------------------------------------------------

    def movable_types(self) -> list[int]:
        """Piece types with at least one legal move right now (picker order)."""
        types: list[int] = []
        for move in self.board.legal_moves:
            piece = self.board.piece_at(move.from_square)
            if piece is None or piece.color != self.board.turn:
                continue
            if piece.piece_type not in types:
                types.append(piece.piece_type)
        return sorted(types, key=PIECE_TYPES.index)

    def movable_squares(self) -> list[int]:
        """Every square holding a side-to-move piece with a legal move on."""
        squares: list[int] = []
        for move in self.board.legal_moves:
            if (
                move.from_square not in squares
                and (p := self.board.piece_at(move.from_square)) is not None
                and p.color == self.board.turn
            ):
                squares.append(move.from_square)
        return sorted(squares)

    def squares_for_type(self, piece_type: int) -> list[int]:
        """Squares holding this side-to-move type with a legal move on."""
        squares: list[int] = []
        for move in self.board.legal_moves:
            if (
                move.from_square not in squares
                and (p := self.board.piece_at(move.from_square)) is not None
                and p.piece_type == piece_type
                and p.color == self.board.turn
            ):
                squares.append(move.from_square)
        return sorted(squares)

    def destinations(self, from_square: int) -> list[int]:
        """Legal destinations for the piece on from_square."""
        return sorted(
            m.to_square for m in self.board.legal_moves if m.from_square == from_square
        )

    def files_for(self, from_square: int) -> list[int]:
        """File indices (0-7) reachable from from_square."""
        return sorted({chess.square_file(sq) for sq in self.destinations(from_square)})

    def ranks_for(self, from_square: int, file_idx: int) -> list[int]:
        """Rank indices (0-7) reachable from from_square on file_idx."""
        return sorted(
            chess.square_rank(sq)
            for sq in self.destinations(from_square)
            if chess.square_file(sq) == file_idx
        )

    def needs_promotion(self, from_square: int, to_square: int) -> bool:
        piece = self.board.piece_at(from_square)
        if piece is None or piece.piece_type != chess.PAWN:
            return False
        last_rank = 7 if piece.color == chess.WHITE else 0
        return chess.square_rank(to_square) == last_rank and any(
            m.from_square == from_square and m.to_square == to_square
            for m in self.board.legal_moves
        )

    def propose(
        self,
        from_square: int,
        to_square: int,
        promotion: int | None = None,
    ) -> chess.Move:
        """Resolve taps to the unique legal move or raise IllegalTap."""
        try:
            if promotion is None and self.needs_promotion(from_square, to_square):
                promotion = chess.QUEEN  # UI should ask; default keeps flow safe
            move = self.board.find_move(from_square, to_square, promotion=promotion)
        except ValueError as exc:
            raise IllegalTap(str(exc)) from exc
        self.pending = move
        return move

    def commit(self) -> chess.Move:
        """Push the proposed move. Returns it for display."""
        if self.pending is None:
            raise IllegalTap("nothing proposed")
        move = self.pending
        san = self.board.san(move)
        self.board.push(move)
        self.pending = None
        if self.recorder is not None:
            self.recorder.on_ply(self.board, move, san, "human")
            self._record_end()
        self._session()
        return move

    def cancel(self) -> None:
        self.pending = None

    def takeback_fullmove(self) -> bool:
        """Undo the last human+engine pair (or single move). Returns moved.
        Popped castlings/en-passants leave rewind phrases for the physical
        board in `last_takeback` — the app board rewinds itself, the real
        board needs telling."""
        if not self.board.move_stack:
            return False
        notes: list[str] = []

        def _pop_note() -> None:
            # Pop FIRST, then inspect: pre-move board state is what makes
            # is_castling/is_en_passant answer truthfully (the reply screen
            # does the mirror image — inspect before push).
            mv = self.board.move_stack[-1]
            self.board.pop()
            if self.board.is_kingside_castling(mv):
                rank = "1" if self.board.turn == chess.WHITE else "8"
                notes.append(f"ALSO move the rook f{rank} → h{rank}")
            elif self.board.is_queenside_castling(mv):
                rank = "1" if self.board.turn == chess.WHITE else "8"
                notes.append(f"ALSO move the rook d{rank} → a{rank}")
            elif self.board.is_en_passant(mv):
                taken = mv.to_square + (-8 if self.board.turn == chess.WHITE else 8)
                notes.append(f"ALSO put the pawn back on {chess.square_name(taken)}")

        _pop_note()
        if self.board.move_stack and self.board.turn != self.human_color:
            _pop_note()
        self.pending = None
        self.last_reply = None
        self.last_takeback = notes or None
        if self.recorder is not None:
            self.recorder.on_takeback(self.board)
        self._session()
        return True

    # -- reply ----------------------------------------------------------

    def apply_engine_move(self, move: chess.Move) -> dict:
        """Push the engine's move; return the display instruction dict."""
        san = self.board.san(move)
        info = describe_reply(self.board, move)
        self.board.push(move)
        self.last_reply = info
        if self.recorder is not None:
            self.recorder.on_ply(self.board, move, san, "engine")
            self._record_end()
        self._session()
        return info

    def _record_end(self) -> None:
        """A finished position closes the game row (result + PGN + FEN)."""
        if self.board.is_game_over(claim_draw=True):
            _status, result = derive(self.board)
            self.recorder.on_game_end(self.board, result)
            self._session()  # saved with over=true; boot starts fresh

    # -- records ---------------------------------------------------------

    def history_sans(self) -> list[str]:
        """SAN strings for the history strip, in move order."""
        board = chess.Board()
        sans: list[str] = []
        for move in self.board.move_stack:
            sans.append(board.san(move))
            board.push(move)
        return sans

    # Backwards-compatible alias for the history strip.
    def move_list(self) -> list[str]:
        return self.history_sans()

    def to_pgn(self, event: str = "MeyChess casual game") -> str:
        import chess.pgn

        game = chess.pgn.Game.from_board(self.board)
        game.headers["Event"] = event
        game.headers["White"] = "Human" if self.human_color == chess.WHITE else "MeyChess"
        game.headers["Black"] = "MeyChess" if self.human_color == chess.WHITE else "Human"
        return str(game)

    def to_fen(self) -> str:
        return self.board.fen()


def describe_reply(board: chess.Board, move: chess.Move) -> dict:
    """Build the physical-board instruction for an engine move.

    Must be called BEFORE board.push(move). Returns glyph/san/plain
    words plus extra physical instructions (castle the rook, remove
    the taken pawn).
    """
    san = board.san(move)
    piece = board.piece_at(move.from_square)
    glyph = GLYPH[piece.piece_type] if piece else ""
    name = PIECE_NAME[piece.piece_type] if piece else "Move"
    dest = chess.square_name(move.to_square)
    capture = board.is_capture(move)

    if board.is_kingside_castling(move):
        plain = "Castles kingside"
        rank = "1" if board.turn == chess.WHITE else "8"
        extra = [f"ALSO move the rook h{rank} → f{rank}"]
    elif board.is_queenside_castling(move):
        plain = "Castles queenside"
        rank = "1" if board.turn == chess.WHITE else "8"
        extra = [f"ALSO move the rook a{rank} → d{rank}"]
    else:
        verb = "takes" if capture else "to"
        plain = f"{name} {verb} {dest}"
        extra = []
        if board.is_en_passant(move):
            taken = chess.square_name(move.to_square + (-8 if board.turn == chess.WHITE else 8))
            extra.append(f"ALSO remove the pawn on {taken}")

    if board.gives_checkmate(move):
        plain += " — checkmate"
    elif board.gives_check(move):
        plain += " — check"

    return {
        "san": san,
        "uci": move.uci(),
        "glyph": glyph,
        "dest": dest,
        "plain": plain,
        "extra": extra,
        "check": board.gives_check(move),
        "mate": board.gives_checkmate(move),
    }
