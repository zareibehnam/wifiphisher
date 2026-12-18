"""Replay only classroom metadata."""

import argparse
import json
import stat
from dataclasses import asdict
from pathlib import Path

from core.defense import CAPTURE, LAB, LIMIT, ROAM, Monitor, Policy, read_capture


def load(path: Path) -> bytes:
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_size > LIMIT:
        raise ValueError
    with path.open("rb") as f:
        return f.read(LIMIT + 1)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pcap", type=Path)
    parser.add_argument("--benign", action="store_true")
    parser.add_argument("--score", type=int, default=40)
    parser.add_argument("--count", type=int, default=3)
    parser.add_argument("--window", type=int, default=10)
    parser.add_argument("--mute", action="append", default=[], metavar="ID:RULE")
    args = parser.parse_args()
    try:
        muted = frozenset((int(k), v) for k, v in (s.split(":") for s in args.mute))
        monitor = Monitor(ROAM, Policy(args.score, args.count, args.window, muted))
        events = read_capture(load(args.pcap) if args.pcap else CAPTURE)
    except (OSError, ValueError):
        parser.error("invalid policy or synthetic PCAP")
    if args.benign:
        if args.pcap:
            parser.error("choose one scenario")
        events = tuple(e for e in events if e.kind == "roam")
    monitor.review(ROAM if args.benign else LAB, events)
    print(
        json.dumps(
            {
                "synthetic": True,
                "authorized": list(monitor.approved),
                "events": list(map(asdict, events)),
                "history": list(map(asdict, monitor.history)),
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
