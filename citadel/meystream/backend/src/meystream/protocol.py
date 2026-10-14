"""Heartbeat + control protocol shared by the MeyStream client and server.

Transport: JSON over HTTP on the LAN (client POSTs heartbeats to the Pi
manager; the manager answers with control messages). Presence itself is
published by the Pi to Supabase for the stage.

Magic defaults use angel numbers; ports and versions never do.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any, Literal

PROTOCOL_VERSION = "meystream/1"

# Heartbeat every 11s; a client is live if seen within the last 66s.
HEARTBEAT_INTERVAL_S = 11
PRESENCE_TIMEOUT_S = 66


@dataclass(frozen=True)
class Heartbeat:
    client_id: str  # e.g. "laptop"
    ts: str  # ISO-8601 timestamp of send
    caps: dict[str, Any] = field(default_factory=dict)  # e.g. {"whip": true, "nvenc": true}

    def wire(self) -> dict[str, Any]:
        return {"v": PROTOCOL_VERSION, "type": "heartbeat", **asdict(self)}


@dataclass(frozen=True)
class GoLive:
    """Server tells the laptop to start publishing."""

    whip_url: str  # MediaMTX WHIP endpoint for the program feed, e.g. http://pi:8889/live/whip
    cam_whip_url: str  # raw-cam sidecar endpoint
    title: str  # canon title the program carries
    bearer: str  # publish bearer token (LAN only, never logged)

    def wire(self) -> dict[str, Any]:
        return {"v": PROTOCOL_VERSION, "type": "go_live", **asdict(self)}


@dataclass(frozen=True)
class StandDown:
    """Server tells the laptop to stop publishing (fallback takes over)."""

    reason: str = ""

    def wire(self) -> dict[str, Any]:
        return {"v": PROTOCOL_VERSION, "type": "stand_down", **asdict(self)}


Message = Heartbeat | GoLive | StandDown
MessageType = Literal["heartbeat", "go_live", "stand_down"]


def parse_wire(payload: dict[str, Any]) -> Message:
    kind = payload.get("type")
    if kind == "heartbeat":
        return Heartbeat(client_id=payload["client_id"], ts=payload["ts"], caps=payload.get("caps", {}))
    if kind == "go_live":
        return GoLive(
            whip_url=payload["whip_url"],
            cam_whip_url=payload["cam_whip_url"],
            title=payload["title"],
            bearer=payload["bearer"],
        )
    if kind == "stand_down":
        return StandDown(reason=payload.get("reason", ""))
    raise ValueError(f"unknown meystream message: {kind!r}")
