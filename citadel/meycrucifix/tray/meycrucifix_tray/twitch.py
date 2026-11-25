"""Twitch OAuth (device code) and the Helix calls the tray needs.

Scopes:
  channel:manage:broadcast   title, category, language, tags
  channel:read:stream_key    fetch the current key instead of pasting it

Reading public chat needs no login; the Pi's IRC bridge keeps doing that
anonymously. This session is for channel management and the stream key.
"""
from __future__ import annotations

import json
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable

SCOPES = [
    "channel:manage:broadcast",
    "channel:read:stream_key",
    "moderator:manage:chat_messages",
]
SCOPE_TEXT = " ".join(SCOPES)

DEVICE_URL = "https://id.twitch.tv/oauth2/device"
TOKEN_URL = "https://id.twitch.tv/oauth2/token"
VALIDATE_URL = "https://id.twitch.tv/oauth2/validate"
HELIX = "https://api.twitch.tv/helix"


class TwitchError(RuntimeError):
    def __init__(self, message: str, status: int = 0) -> None:
        super().__init__(message)
        self.status = status


class NotConnected(TwitchError):
    pass


class DevicePending(TwitchError):
    pass


class DeviceSlowDown(TwitchError):
    pass


class DeviceExpired(TwitchError):
    pass


class DeviceDenied(TwitchError):
    pass


def _post_form(url: str, fields: dict[str, str]) -> dict:
    data = urllib.parse.urlencode(fields).encode()
    request = urllib.request.Request(
        url, data=data, headers={"Content-Type": "application/x-www-form-urlencoded"}, method="POST"
    )
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        body = exc.read()
        try:
            payload = json.loads(body)
        except ValueError:
            payload = {}
        message = str(payload.get("message") or exc.reason or exc)
        if message == "authorization_pending":
            raise DevicePending(message, exc.code) from exc
        if message == "slow_down":
            raise DeviceSlowDown(message, exc.code) from exc
        if message == "expired_token":
            raise DeviceExpired(message, exc.code) from exc
        if message in ("access_denied", "authorization_denied"):
            raise DeviceDenied(message, exc.code) from exc
        raise TwitchError(message, exc.code) from exc
    except urllib.error.URLError as exc:
        raise TwitchError("Twitch unreachable: %s" % exc, 0) from exc


def _get_json(url: str, headers: dict[str, str]) -> dict:
    request = urllib.request.Request(url, headers=headers, method="GET")
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            return json.load(response)
    except urllib.error.HTTPError as exc:
        body = exc.read()
        try:
            payload = json.loads(body)
        except ValueError:
            payload = {}
        raise TwitchError(str(payload.get("message") or exc.reason or exc), exc.code) from exc
    except urllib.error.URLError as exc:
        raise TwitchError("Twitch unreachable: %s" % exc, 0) from exc


class TwitchClient:
    """A user-token session with persistent refresh-token rotation."""

    def __init__(
        self,
        client_id: str,
        client_secret: str,
        tokens: dict[str, Any],
        save_tokens: Callable[[dict], None],
    ) -> None:
        self.client_id = client_id.strip()
        self.client_secret = client_secret.strip()
        self.tokens = dict(tokens)
        self.save_tokens = save_tokens
        self.user: dict | None = None

    # ---- token lifecycle ---------------------------------------------
    @property
    def connected(self) -> bool:
        return bool(self.tokens.get("access_token"))

    @property
    def scopes(self) -> list[str]:
        raw = self.tokens.get("scopes") or []
        if isinstance(raw, str):
            return raw.split()
        return [str(scope) for scope in raw]

    def _store(self, payload: dict) -> None:
        access = payload.get("access_token", "")
        if not access:
            raise TwitchError("Twitch did not return an access token")
        expires = int(payload.get("expires_in") or 0)
        scopes = payload.get("scope") or self.tokens.get("scopes", SCOPES)
        if isinstance(scopes, str):
            scopes = scopes.split()
        self.tokens.update(
            {
                "access_token": access,
                "refresh_token": payload.get("refresh_token") or self.tokens.get("refresh_token", ""),
                "expires_at": time.time() + max(0, expires - 60),
                "scopes": list(scopes),
            }
        )
        self.save_tokens(self.tokens)

    def refresh(self) -> None:
        refresh = self.tokens.get("refresh_token")
        if not refresh:
            raise NotConnected("No Twitch session — connect first")
        fields = {
            "grant_type": "refresh_token",
            "refresh_token": refresh,
            "client_id": self.client_id,
        }
        if self.client_secret:
            fields["client_secret"] = self.client_secret
        self._store(_post_form(TOKEN_URL, fields))

    def ensure_token(self) -> str:
        if not self.connected:
            raise NotConnected("No Twitch session — connect first")
        if float(self.tokens.get("expires_at") or 0) < time.time() + 300:
            self.refresh()
        return str(self.tokens["access_token"])

    def validate(self) -> dict:
        token = self.ensure_token()
        payload = _get_json(VALIDATE_URL, {"Authorization": "OAuth " + token})
        self.tokens["login"] = payload.get("login", self.tokens.get("login", ""))
        self.tokens["user_id"] = payload.get("user_id", self.tokens.get("user_id", ""))
        scopes = payload.get("scopes", self.tokens.get("scopes", SCOPES))
        if isinstance(scopes, str):
            scopes = scopes.split()
        self.tokens["scopes"] = list(scopes)
        self.tokens["expires_at"] = time.time() + max(0, int(payload.get("expires_in") or 0) - 60)
        self.save_tokens(self.tokens)
        return payload

    # ---- device code flow --------------------------------------------
    def device_start(self) -> dict:
        if not self.client_id:
            raise TwitchError("No Twitch client ID — add one under App credentials")
        return _post_form(DEVICE_URL, {"client_id": self.client_id, "scopes": SCOPE_TEXT})

    def device_poll(self, device_code: str) -> dict:
        fields = {
            "client_id": self.client_id,
            "scopes": SCOPE_TEXT,
            "device_code": device_code,
            "grant_type": "urn:ietf:params:oauth:grant-type:device_code",
        }
        if self.client_secret:
            fields["client_secret"] = self.client_secret
        payload = _post_form(TOKEN_URL, fields)
        self._store(payload)
        return payload

    def disconnect(self) -> None:
        self.tokens = {}
        self.user = None

    # ---- helix --------------------------------------------------------
    def _helix(self, method: str, path: str, body: dict | None = None) -> dict:
        token = self.ensure_token()
        url = HELIX + path
        data = json.dumps(body).encode() if body is not None else None
        attempt = 0
        while True:
            headers = {
                "Authorization": "Bearer " + token,
                "Client-Id": self.client_id,
            }
            if data is not None:
                headers["Content-Type"] = "application/json"
            request = urllib.request.Request(url, data=data, headers=headers, method=method)
            try:
                with urllib.request.urlopen(request, timeout=20) as response:
                    body = response.read()
                if not body:
                    # Twitch's PATCH /helix/channels returns 204 No Content.
                    return {}
                return json.loads(body)
            except urllib.error.HTTPError as exc:
                payload: dict = {}
                try:
                    payload = json.loads(exc.read())
                except ValueError:
                    pass
                if exc.code == 401 and attempt == 0:
                    attempt += 1
                    self.refresh()
                    token = str(self.tokens["access_token"])
                    continue
                raise TwitchError(str(payload.get("message") or exc.reason or exc), exc.code) from exc
            except urllib.error.URLError as exc:
                raise TwitchError("Twitch unreachable: %s" % exc, 0) from exc

    def get_user(self) -> dict:
        payload = self._helix("GET", "/users")
        data = payload.get("data") or []
        if not data:
            raise TwitchError("Twitch returned no user for this token")
        self.user = data[0]
        self.tokens["login"] = self.user.get("login", "")
        self.tokens["user_id"] = self.user.get("id", "")
        self.save_tokens(self.tokens)
        return self.user

    def get_channel(self, broadcaster_id: str) -> dict:
        payload = self._helix("GET", "/channels?broadcaster_id=" + urllib.parse.quote(broadcaster_id))
        data = payload.get("data") or []
        if not data:
            raise TwitchError("Twitch returned no channel")
        return data[0]

    def patch_channel(self, broadcaster_id: str, fields: dict) -> None:
        self._helix("PATCH", "/channels?broadcaster_id=" + urllib.parse.quote(broadcaster_id), fields)

    def search_categories(self, query: str) -> list[dict]:
        if not query.strip():
            return []
        payload = self._helix(
            "GET", "/search/categories?first=8&query=" + urllib.parse.quote(query.strip())
        )
        return list(payload.get("data") or [])

    def search_games(self, query: str) -> list[dict]:
        """Exact-name game lookup (e.g. "Graveyard Keeper 2" -> II)."""
        if not query.strip():
            return []
        payload = self._helix("GET", "/games?name=" + urllib.parse.quote(query.strip()))
        return list(payload.get("data") or [])

    def delete_chat_message(
        self, broadcaster_id: str, moderator_id: str, message_id: str
    ) -> None:
        """Delete one chat line via Helix (requires manage-chat-messages)."""
        path = (
            "/moderation/chat?broadcaster_id="
            + urllib.parse.quote(str(broadcaster_id))
            + "&moderator_id="
            + urllib.parse.quote(str(moderator_id))
            + "&message_id="
            + urllib.parse.quote(str(message_id))
        )
        self._helix("DELETE", path)

    def get_stream_key(self, broadcaster_id: str) -> str:
        payload = self._helix(
            "GET", "/streams/key?broadcaster_id=" + urllib.parse.quote(broadcaster_id)
        )
        data = payload.get("data") or []
        if not data or not data[0].get("stream_key"):
            raise TwitchError("Twitch did not return a stream key")
        return str(data[0]["stream_key"])
