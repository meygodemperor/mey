#!/usr/bin/env python3
"""Launcher for the MeyCrucifix tray.

The Ayatana AppIndicator GI typelib is vendored because the Zorin image has
libayatana-appindicator3 installed but not its Python introspection package.
Keeping it here means the tray needs no sudo and no pip installs.
"""
from __future__ import annotations

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TYPELIB = os.path.join(HERE, "vendor", "girepository-1.0")
if os.path.isdir(TYPELIB):
    existing = os.environ.get("GI_TYPELIB_PATH", "")
    os.environ["GI_TYPELIB_PATH"] = TYPELIB + (":" + existing if existing else "")
sys.path.insert(0, HERE)

from meycrucifix_tray.app import main  # noqa: E402

if __name__ == "__main__":
    raise SystemExit(main())
