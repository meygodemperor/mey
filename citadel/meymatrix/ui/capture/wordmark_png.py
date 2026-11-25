#!/usr/bin/env python3
"""Render a MeyWordmark to a trimmed, transparent PNG.

Loads the built capture bundle on a throwaway localhost server, waits for the
web fonts, screenshots with omit_background=True, then trims the transparent
border with Pillow.
"""
from __future__ import annotations

import argparse
import functools
import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright
from PIL import Image


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args) -> None:
        pass


def serve(directory: Path):
    handler = functools.partial(_QuietHandler, directory=str(directory))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("element")
    ap.add_argument("--mode", default="light")
    ap.add_argument("--size", type=int, default=200)
    ap.add_argument("--dsf", type=int, default=3)
    ap.add_argument("--dist", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--pad", type=int, default=0)
    args = ap.parse_args()

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    httpd, base = serve(Path(args.dist))
    url = f"{base}/index.html?component=wordmark&element={args.element}&mode={args.mode}&size={args.size}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_context(
                viewport={"width": 2400, "height": 1200},
                device_scale_factor=args.dsf,
            ).new_page()
            page.goto(url, wait_until="load")
            page.evaluate("() => document.fonts.ready")
            page.wait_for_timeout(300)
            page.screenshot(path=str(out), omit_background=True, timeout=120000)
            browser.close()
    finally:
        httpd.shutdown()

    im = Image.open(out).convert("RGBA")
    bbox = im.getbbox()
    if bbox:
        if args.pad:
            bbox = (bbox[0] - args.pad, bbox[1] - args.pad, bbox[2] + args.pad, bbox[3] + args.pad)
        im = im.crop(bbox)
    im.save(out)
    print(f"wrote {out} ({im.width}x{im.height})")


if __name__ == "__main__":
    main()
