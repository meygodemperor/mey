"""Client for the Pi's control plane (server.py on :8900)."""
from __future__ import annotations

import json
import socket
import urllib.error
import urllib.request


class PiError(RuntimeError):
    def __init__(self, message: str, status: int = 0) -> None:
        super().__init__(message)
        self.status = status


class PiClient:
    def __init__(
        self,
        host: str,
        port: int,
        token: str,
        rtsp_port: int = 8556,
        timeout: float = 4.0,
    ) -> None:
        self.host = host
        self.port = int(port)
        self.token = token
        self.rtsp_port = int(rtsp_port)
        self.timeout = timeout

    @property
    def base(self) -> str:
        return "http://%s:%d" % (self.host, self.port)

    def _request(self, method: str, path: str, payload: dict | None = None) -> dict:
        data = None
        headers = {"Authorization": "Bearer " + self.token}
        if payload is not None:
            data = json.dumps(payload).encode()
            headers["Content-Type"] = "application/json"
        request = urllib.request.Request(self.base + path, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(request, timeout=self.timeout) as response:
                body = response.read()
        except urllib.error.HTTPError as exc:
            body = exc.read()
            try:
                message = json.loads(body).get("error") or str(exc)
            except Exception:  # noqa: BLE001
                message = str(exc)
            raise PiError(message, exc.code) from exc
        except (urllib.error.URLError, socket.timeout, ConnectionError) as exc:
            raise PiError("Pi unreachable: %s" % exc, 0) from exc
        try:
            value = json.loads(body)
        except ValueError as exc:
            raise PiError("Bad response from the Pi", 0) from exc
        if not isinstance(value, dict):
            raise PiError("Bad response from the Pi", 0)
        return value

    def state(self) -> dict:
        return self._request("GET", "/control/state")

    def start(self, lease: bool = True) -> dict:
        return self._request("POST", "/control/push", {"on": True, "lease": bool(lease)})

    def stop(self) -> dict:
        return self._request("POST", "/control/push", {"on": False})

    def set_key(self, key: str) -> dict:
        return self._request("POST", "/control/key", {"key": key})

    def set_channel(self, channel: str) -> dict:
        return self._request("POST", "/control/channel", {"channel": channel})

    def set_pin(self, text: str) -> dict:
        return self._request("POST", "/control/pin", {"text": text})

    def restart_pusher(self) -> dict:
        return self._request("POST", "/control/restart")

    @property
    def preview_url(self) -> str:
        return "http://%s:%d/" % (self.host, self.port)

    @property
    def rtsp_cam(self) -> str:
        return "rtsp://%s:%d/cam" % (self.host, self.rtsp_port) if self.rtsp_port else ""
