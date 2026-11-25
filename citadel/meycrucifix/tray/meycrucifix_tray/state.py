"""The stream status shared by the tray icon, its menu and the stage.

The stage uses the same three values in `stage.css` (`--status-*`). Keep them
in step: red only when the push is genuinely off, yellow while a broadcast is
coming up or failing, orange only once Twitch confirms the channel is live.
"""
from __future__ import annotations

from dataclasses import dataclass

OFFLINE = "offline"
CONNECTING = "connecting"
LIVE = "live"
FAILING = "failing"

COLORS = {
    OFFLINE: "#ff0606",
    CONNECTING: "#f2b705",
    FAILING: "#f2b705",
    LIVE: "#ff6a00",
}

LABELS = {
    OFFLINE: "Offline",
    CONNECTING: "Connecting",
    FAILING: "Failing",
    LIVE: "Live",
}

ICONS = {
    OFFLINE: "meycrucifix-disc-offline",
    CONNECTING: "meycrucifix-disc-connecting",
    FAILING: "meycrucifix-disc-failing",
    LIVE: "meycrucifix-disc-live",
}


@dataclass(frozen=True)
class Status:
    state: str
    detail: str
    viewers: str | None = None

    @property
    def color(self) -> str:
        return COLORS[self.state]

    @property
    def label(self) -> str:
        return LABELS[self.state]

    @property
    def icon(self) -> str:
        return ICONS[self.state]

    @property
    def viewers_text(self) -> str:
        if not self.viewers:
            return ""
        return "%s viewer%s" % (self.viewers, "" if str(self.viewers) == "1" else "s")


def derive(pi_state: dict | None, reachable: bool) -> Status:
    """Map the Pi's health payload to a single status.

    `pi_state` is `/control/state`: desired/running/live/pusher_ok/push_note.
    Offline is reserved for an off push (or a Pi we cannot reach). A push that
    is wanted but not live yet is CONNECTING; a wanted push whose pusher is
    unhealthy is FAILING. Both are yellow, never red.
    """
    if not reachable or pi_state is None:
        return Status(OFFLINE, "Pi unreachable")

    viewers = pi_state.get("viewers")
    viewers = str(viewers) if viewers not in (None, "") else None
    note = str(pi_state.get("push_note") or "")
    desired = bool(pi_state.get("desired"))

    if not desired:
        return Status(OFFLINE, "Stream off")

    if bool(pi_state.get("live")):
        return Status(LIVE, "Live on Twitch", viewers)

    pusher_ok = pi_state.get("pusher_ok")
    if pusher_ok is False:
        detail = "Failing"
        if note == "ended":
            detail = "Failing: Twitch rejected the key"
        elif note == "stalled":
            detail = "Failing: push stalled"
        elif note == "no-audio":
            detail = "Failing: no audio"
        elif note:
            detail = "Failing: " + note
        return Status(FAILING, detail, viewers)

    return Status(CONNECTING, "Starting the broadcast", viewers)
