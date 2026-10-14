"""MediaMTX control-API client (stdlib only — runs on the Pi as-is)."""

from __future__ import annotations

import base64
import json
import urllib.request
from dataclasses import dataclass


@dataclass(frozen=True)
class PathStatus:
    name: str
    ready: bool
    online: bool
    source: str | None
    readers: int


def _req(api_base: str, api_pass: str, path: str, timeout: float) -> object:
    req = urllib.request.Request(f"{api_base}{path}")
    basic = base64.b64encode(f"manager:{api_pass}".encode()).decode()
    req.add_header("Authorization", f"Basic {basic}")
    with urllib.request.urlopen(req, timeout=timeout) as res:
        return json.loads(res.read().decode())


class MtxApi:
    def __init__(self, api_base: str = "http://127.0.0.1:9997", api_pass: str = "", timeout: float = 11) -> None:
        self._base = api_base.rstrip("/")
        self._pass = api_pass
        self._timeout = timeout

    def list_paths(self) -> list[PathStatus]:
        payload = _req(self._base, self._pass, "/v3/paths/list", self._timeout)
        assert isinstance(payload, dict)
        items = payload.get("items", [])
        return [
            PathStatus(
                name=i.get("name", ""),
                ready=bool(i.get("ready")),
                online=bool(i.get("online")),
                source=i.get("source"),
                readers=len(i.get("readers", [])),
            )
            for i in items
            if isinstance(i, dict)
        ]

    def path_ready(self, name: str) -> bool:
        return any(p.name == name and p.ready for p in self.list_paths())
