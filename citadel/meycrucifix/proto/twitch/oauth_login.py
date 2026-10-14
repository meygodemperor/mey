#!/usr/bin/env python3
"""MeyCrucifix — one-time Twitch OAuth login.

Runs on a machine WITH a browser (the laptop). Serves the registered redirect
http://localhost:3000, catches the authorization code, exchanges it for a
broadcaster access token + refresh token, and writes them 0600 to
~/.config/meycrucifix/twitch-token.json.

App credentials are read from ~/.config/meycrucifix/twitch-app.json (0600).
Nothing here is committed. Run:  python3 oauth_login.py
"""
import http.server
import json
import os
import secrets
import socketserver
import sys
import urllib.parse
import urllib.request
import webbrowser

APP = os.path.expanduser("~/.config/meycrucifix/twitch-app.json")
OUT = os.path.expanduser("~/.config/meycrucifix/twitch-token.json")
SCOPE = "channel:manage:broadcast"
REDIRECT = "http://localhost:3000"
PORT = 3000

_state = secrets.token_urlsafe(24)
_holder = {}


def post_form(url, data):
    body = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(url, data=body, method="POST")
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def get_json(url, token, client_id):
    req = urllib.request.Request(url, headers={
        "Authorization": "Bearer " + token, "Client-Id": client_id})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        params = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        if "error" in params:
            _holder["error"] = params.get("error_description", params["error"])[0]
            msg = b"<h2>Authorization failed.</h2><p>Return to the terminal.</p>"
        elif params.get("code") and params.get("state", [None])[0] == _state:
            _holder["code"] = params["code"][0]
            msg = b"<h2>MeyCrucifix: authorized.</h2><p>You can close this tab.</p>"
        else:
            self.send_response(400)
            self.end_headers()
            self.wfile.write(b"Bad or missing state.")
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/html")
        self.end_headers()
        self.wfile.write(msg)

    def log_message(self, *a):
        pass


def main():
    with open(APP) as f:
        app = json.load(f)
    cid, secret = app["client_id"], app["client_secret"]

    auth = "https://id.twitch.tv/oauth2/authorize?" + urllib.parse.urlencode({
        "client_id": cid, "redirect_uri": REDIRECT, "response_type": "code",
        "scope": SCOPE, "state": _state})
    print("Open this URL and authorize:\n\n%s\n" % auth, flush=True)
    try:
        webbrowser.open(auth)
    except Exception:
        pass

    with socketserver.TCPServer(("127.0.0.1", PORT), Handler) as httpd:
        while "code" not in _holder and "error" not in _holder:
            httpd.handle_request()

    if "error" in _holder:
        print("ERROR:", _holder["error"])
        sys.exit(1)

    tok = post_form("https://id.twitch.tv/oauth2/token", {
        "client_id": cid, "client_secret": secret, "code": _holder["code"],
        "grant_type": "authorization_code", "redirect_uri": REDIRECT})
    with open(OUT, "w") as f:
        json.dump(tok, f, indent=2)
    os.chmod(OUT, 0o600)

    user = get_json("https://api.twitch.tv/helix/users", tok["access_token"], cid)
    u = user["data"][0]
    print("Authorized as: %s (id %s)" % (u["login"], u["id"]))
    print("Token saved to %s" % OUT)


if __name__ == "__main__":
    main()
