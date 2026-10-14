"""Supabase REST helper (stdlib only — no supabase-py on the Pi).

The manager authenticates with the service-role key (server-side only) and
touches just the MeyStream tables.
"""

from __future__ import annotations

import json
import urllib.request
from typing import Any


def _req(url: str, service_key: str, method: str, body: dict[str, Any] | None, timeout: float) -> Any:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("apikey", service_key)
    req.add_header("Authorization", f"Bearer {service_key}")
    req.add_header("Content-Type", "application/json")
    req.add_header("Prefer", "return=representation")
    with urllib.request.urlopen(req, timeout=timeout) as res:
        raw = res.read().decode()
        return json.loads(raw) if raw else None


class SupaAdmin:
    def __init__(self, base_url: str, service_key: str, timeout: float = 11) -> None:
        self._rest = base_url.rstrip("/") + "/rest/v1"
        self._key = service_key
        self._timeout = timeout

    @property
    def configured(self) -> bool:
        return bool(self._rest.startswith("http")) and bool(self._key)

    def get_state(self) -> dict[str, Any] | None:
        rows = _req(f"{self._rest}/meystream_state?id=eq.1", self._key, "GET", None, self._timeout)
        if isinstance(rows, list) and rows:
            row = rows[0]
            return row if isinstance(row, dict) else None
        return None

    def patch_state(self, patch: dict[str, Any]) -> None:
        _req(f"{self._rest}/meystream_state?id=eq.1", self._key, "PATCH", patch, self._timeout)
