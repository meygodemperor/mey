"""Current-session persistence: the live game survives restarts.
No Kivy imports allowed.

The appliance reboots (power blip, deploy, crash) with the physical
board mid-game; without this module every restart reset to move 1 and
the app stopped "remembering" moves — every later tap was evaluated
against an empty game. The controller fires `on_session` after every
mutation; Ctx wires it to `save_current`, and restores on boot.
"""

from __future__ import annotations

import json
import os

SESSION_PATH = os.path.join(
    os.path.expanduser("~"), ".config", "meychess", "current.json")


def _path(path: str | None) -> str | None:
    p = path or os.environ.get("MEYCHESS_SESSION") or SESSION_PATH
    return None if p == "off" else p


def save_current(controller, level: str, path: str | None = None) -> None:
    """Dump the live game. Guarded: persistence never breaks a move."""
    p = _path(path)
    if p is None:
        return
    try:
        state = {
            "v": 1,
            "game_id": getattr(controller.recorder, "game_id", None)
            if controller.recorder is not None else None,
            "human_color": controller.human_color,
            "level": level,
            "uci": [m.uci() for m in controller.board.move_stack],
            "over": controller.board.is_game_over(claim_draw=True),
        }
        os.makedirs(os.path.dirname(p), exist_ok=True)
        tmp = p + ".tmp"
        with open(tmp, "w") as f:
            json.dump(state, f)
        os.replace(tmp, p)
    except Exception:
        pass


def clear_current(path: str | None = None) -> None:
    p = _path(path)
    if p is None:
        return
    try:
        if os.path.exists(p):
            os.remove(p)
    except Exception:
        pass


def load_current(path: str | None = None) -> dict | None:
    """The saved game, or None. Finished/corrupt sessions are discarded:
    a game that ended cleanly should never be restored."""
    p = _path(path)
    if p is None:
        return None
    try:
        with open(p) as f:
            state = json.load(f)
        if state.get("v") != 1 or state.get("over") or not state.get("uci"):
            clear_current(p)
            return None
        if not isinstance(state.get("human_color"), bool):
            clear_current(p)
            return None
        return state
    except Exception:
        clear_current(p)
        return None


def restore_current(controller, state: dict) -> bool:
    """Replay a saved game into the controller. All-or-nothing: a single
    illegal UCI discards the session (corrupt save, fresh game)."""
    import chess

    try:
        board = chess.Board()
        for uci in state["uci"]:
            board.push_uci(uci)
    except Exception:
        return False
    controller.human_color = state["human_color"]
    controller.board = board
    controller.pending = None
    controller.last_reply = None
    return True
