#!/usr/bin/env python3
"""Deterministic MeyEye / MeyGateway frame capture.

Renders the real @meymatrix/ui components in headless Chromium on a
transparent background, then drives the idle motion (blink + gaze wander)
frame-by-frame so the output is smooth and fully reproducible.

For each frame at time t = i / fps:
  - every blink group gets scaleY(phase) with the exact component curve
    (0%,93%,100% -> 1 ; 95%,96% -> 0.08 over a 4.6s loop), phase offset per
    eye preserved from the component's own animation-delay.
  - every pupil group gets a seeded, deterministic idle-wander translate.

Screenshots use omit_background=True so PNG alpha is preserved.
"""
from __future__ import annotations

import argparse
import functools
import http.server
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args) -> None:  # noqa: D401 - silence request logs
        pass


def serve(directory: Path) -> tuple[http.server.ThreadingHTTPServer, str]:
    """Serve `directory` on an ephemeral localhost port; return (server, base_url).

    ES-module scripts are blocked over file:// by CORS, so capture runs
    against a throwaway localhost server we own and shut down.
    """
    handler = functools.partial(_QuietHandler, directory=str(directory))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{httpd.server_address[1]}"

BLINK_SECONDS = 4.6
PUPIL_MAX_TRAVEL = 49.352 * 0.16

# Injected after mount. Defines window.__mey(t) which poses every eye.
SET_FRAME_JS = r"""
window.__mey = (() => {
  const T = 4.6, MAXT = 49.352 * 0.16, DT = 1 / __FPS__;
  const eyes = [...document.querySelectorAll('svg')].map((svg, i) => {
    const blinks = [...svg.querySelectorAll(':scope > g')];
    const pupilCircle = svg.querySelector('circle#pupil');
    const pupilG = pupilCircle ? pupilCircle.parentElement : null;
    let off = 0;
    if (blinks[0]) {
      const d = getComputedStyle(blinks[0]).animationDelay || '0s';
      off = Math.abs(parseFloat(d)) || 0;
    }
    let s = (0x9e3779b9 ^ Math.imul(i + 1, 2654435761)) >>> 0;
    const rng = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const st = { pos: { x: 0, y: 0 }, tgt: { x: 0, y: 0 }, next: 0, rng };
    const pick = () => {
      const gx = rng() * 2 - 1, gy = rng() * 2 - 1;
      const d = Math.hypot(gx, gy) || 1;
      st.tgt = { x: (gx / d) * MAXT, y: (gy / d) * MAXT };
    };
    pick();
    st.next = 1.5 + rng() * 2.5;
    return { blinks, pupilG, off, st };
  });
  const scaleY = (p) => {
    p = ((p % T) + T) % T;
    if (p < 0.93 * T) return 1;
    if (p < 0.95 * T) return 1 - (1 - 0.08) * ((p - 0.93 * T) / (0.02 * T));
    if (p < 0.96 * T) return 0.08;
    return 0.08 + (1 - 0.08) * ((p - 0.96 * T) / (0.04 * T));
  };
  return (t) => {
    for (const e of eyes) {
      const sy = scaleY(t + e.off).toFixed(4);
      for (const g of e.blinks) {
        g.style.animation = 'none';
        g.style.transformBox = 'fill-box';
        g.style.transformOrigin = 'center';
        g.style.transform = 'scaleY(' + sy + ')';
      }
      const st = e.st;
      if (t >= st.next) {
        st.next = t + 1.5 + st.rng() * 2.5;
        const gx = st.rng() * 2 - 1, gy = st.rng() * 2 - 1;
        const d = Math.hypot(gx, gy) || 1;
        st.tgt = { x: (gx / d) * MAXT, y: (gy / d) * MAXT };
      }
      const k = Math.min(1, DT * 2.5);
      st.pos.x += (st.tgt.x - st.pos.x) * k;
      st.pos.y += (st.tgt.y - st.pos.y) * k;
      if (e.pupilG) {
        e.pupilG.setAttribute(
          'transform',
          'translate(' + st.pos.x.toFixed(2) + ',' + st.pos.y.toFixed(2) + ')',
        );
      }
    }
  };
})();
"""


def seed_math_random(seed: int) -> str:
    return (
        "(() => { let s = %d | 0; Math.random = () => {"
        " s = (s + 0x6d2b79f5) | 0;"
        " let t = Math.imul(s ^ (s >>> 15), 1 | s);"
        " t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;"
        " return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();" % seed
    )


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("component", choices=["eye", "gateway"])
    ap.add_argument("--element", default="sun")
    ap.add_argument("--width", type=int, required=True)
    ap.add_argument("--height", type=int, required=True)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--duration", type=float, default=15.0)
    ap.add_argument("--seed", type=int, default=1337)
    ap.add_argument("--dist", required=True)
    ap.add_argument("--frames", required=True)
    args = ap.parse_args()

    frames = Path(args.frames)
    frames.mkdir(parents=True, exist_ok=True)
    n = int(round(args.duration * args.fps))
    set_frame = SET_FRAME_JS.replace("__FPS__", str(args.fps))

    httpd, base = serve(Path(args.dist))
    url = (
        f"{base}/index.html"
        f"?component={args.component}&element={args.element}"
    )

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            ctx = browser.new_context(
                viewport={"width": args.width, "height": args.height},
                device_scale_factor=1,
            )
            page = ctx.new_page()
            page.add_init_script(seed_math_random(args.seed))
            page.goto(url, wait_until="load")
            page.wait_for_timeout(400)
            # We own the motion from here: stop the component's rAF gaze loop.
            page.evaluate("() => { window.requestAnimationFrame = () => 0; }")
            page.wait_for_timeout(50)
            page.evaluate(set_frame)
            for i in range(n):
                page.evaluate("(t) => window.__mey(t)", i / args.fps)
                page.screenshot(
                    path=str(frames / f"{i:04d}.png"),
                    omit_background=True,
                )
            browser.close()
    finally:
        httpd.shutdown()
    print(f"wrote {n} frames -> {frames}")


if __name__ == "__main__":
    main()
