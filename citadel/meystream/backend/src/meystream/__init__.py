"""MeyStream orchestration package.

Submodules (implemented in later milestones):
- protocol: heartbeat + GO_LIVE/STOP message schema shared by client and server.
- title: Crucify stream-detail rules (labor/day/session) ported from start-stream.
- client: laptop sender daemon (headless OBS, heartbeat).
- server: Pi/VPS stream manager (presence, handoff, midnight rollover).
"""

__all__ = ["__version__"]
__version__ = "0.1.0"
