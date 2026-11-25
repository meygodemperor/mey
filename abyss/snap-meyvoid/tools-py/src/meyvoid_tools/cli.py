"""meyvoid-tools CLI."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path


def _default_out() -> Path:
    here = Path(__file__).resolve()
    # cli.py parents: [meyvoid_tools, src, tools-py, meyvoid(umbrella)]
    root = here.parents[3]
    return root / "pnpm-workspace/meyvoid-core-ts/src/sigils"


def cmd_inspect(args: argparse.Namespace) -> int:
    from .sigils.manifest import BRANDS, source_path
    from .sigils.parse import parse_master

    spec = BRANDS[args.brand]
    text = source_path(args.brand).read_text()
    data = parse_master(text, args.brand, spec.view_box, spec.accent)
    print(f"brand={data.brand} viewBox={data.view_box}")
    print(f"surround: {len(data.surround_d)} chars fill={data.surround_fill}")
    print(f"eye: {len(data.eye_d)} chars")
    print(f"pupil: cx={data.pupil.cx} cy={data.pupil.cy} r={data.pupil.r}")
    return 0


def cmd_generate(args: argparse.Namespace) -> int:
    from .sigils import knockout as ko_mod
    from .sigils.emit import clean_master_svg, emit_brand, emit_index, paths_ts
    from .sigils.manifest import BRANDS, source_path
    from .sigils.parse import parse_master

    brands = sorted(BRANDS) if args.all else [args.brand]
    out = Path(args.out) if args.out else _default_out()
    changed = False
    for brand in brands:
        spec = BRANDS[brand]
        text = source_path(brand).read_text()
        data = parse_master(text, brand, spec.view_box, spec.accent)
        data = ko_mod.knockout(data)
        if args.check:
            existing_bg = (out / f"{brand}.bg.svg").read_text()
            if existing_bg != clean_master_svg(text, pupil_fill=spec.bg):
                print(f"STALE: {brand}.bg.svg — re-run generate")
                changed = True
            existing_ts = (out / f"{brand}.paths.ts").read_text()
            if existing_ts != paths_ts(data):
                print(f"STALE: {brand}.paths.ts — re-run generate")
                changed = True
        else:
            for p in emit_brand(data, text, out, spec.bg):
                print(f"wrote {p}")
    if not args.check:
        idx = emit_index(brands if args.all else sorted(
            {b for b in BRANDS if (out / f"{b}.bg.svg").exists()} | set(brands)
        ), out)
        print(f"wrote {idx}")
    return 1 if changed else 0


def cmd_clean(args: argparse.Namespace) -> int:
    from .sigils.clean import clean_all

    if not args.all and not args.brand:
        print("clean needs --all or --brand")
        return 2
    out = clean_all(write=args.write,
                    brands=None if args.all else [args.brand])
    if not args.write:
        for brand, svg in out.items():
            if args.all or brand == args.brand:
                print(f"--- {brand} ({len(svg)} chars) ---")
                print(svg[:600])
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="meyvoid-tools")
    sub = ap.add_subparsers(dest="cmd", required=True)

    si = sub.add_parser("sigils")
    ssub = si.add_subparsers(dest="sub", required=True)

    pi = ssub.add_parser("inspect")
    pi.add_argument("--brand", required=True, choices=["god", "cult", "hero", "buddy"])
    pi.set_defaults(fn=cmd_inspect)

    pg = ssub.add_parser("generate")
    pg.add_argument("--brand", choices=["god", "cult", "hero", "buddy"])
    pg.add_argument("--all", action="store_true")
    pg.add_argument("--out", default=None)
    pg.add_argument("--check", action="store_true")
    pg.set_defaults(fn=cmd_generate)

    pc = ssub.add_parser("clean")
    pc.add_argument("--brand", choices=["god", "cult", "hero", "buddy"])
    pc.add_argument("--all", action="store_true")
    pc.add_argument("--write", action="store_true",
                    help="write canonical bases into assets/sigils/base/")
    pc.set_defaults(fn=cmd_clean)

    args = ap.parse_args(argv)
    if args.cmd == "sigils" and args.sub == "generate" and not args.all and not args.brand:
        ap.error("generate needs --all or --brand")
    return args.fn(args)


if __name__ == "__main__":
    sys.exit(main())
