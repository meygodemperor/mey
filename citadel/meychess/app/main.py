#!/usr/bin/env python3
"""Dev shim: `uv run app/main.py [--simulate | --exact]` == `meychess`."""

from meychess.cli import main

if __name__ == "__main__":
    raise SystemExit(main())
