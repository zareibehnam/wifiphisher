"""Read-only inventory viewer. Fictional data by default."""

import argparse
import sys
import time
from collections.abc import Iterator
from dataclasses import replace

from core.hardware import Diagnostic, Inventory, Issue, MockProvider, Snapshot
from core.hardware.diagnostics import Source, json_line, render
from core.hardware.linux import LinuxProvider
from scripts.demo import fixtures


def synthetic(scenario: str) -> Iterator[Snapshot]:
    initial = fixtures()
    provider = MockProvider(initial)
    inventory = Inventory(provider)
    if scenario == "empty":
        provider.adapters = ()
    elif scenario == "missing-iw":
        provider.adapters = tuple(
            replace(
                a, channels=(), modes=(), ap=None, monitor=None, issue=Issue.MISSING_IW
            )
            for a in initial
        )
    yield inventory.refresh()
    if scenario == "reconnect":
        provider.adapters = initial[:1]
        yield inventory.refresh()
        provider.adapters = initial
        yield inventory.refresh()


def local(samples: int) -> Iterator[Snapshot]:
    if sys.platform != "linux":
        yield Snapshot(Diagnostic.UNSUPPORTED_PLATFORM)
        return
    inventory = Inventory(LinuxProvider())
    for index in range(samples):
        if index:
            time.sleep(1)
        yield inventory.refresh()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    source_options = parser.add_mutually_exclusive_group()
    source_options.add_argument(
        "--local", action="store_true", help="Read this Linux host's adapter metadata"
    )
    source_options.add_argument(
        "--scenario",
        choices=["demo", "reconnect", "missing-iw", "empty"],
        default="demo",
    )
    parser.add_argument(
        "--samples",
        type=int,
        choices=range(1, 11),
        help="Local reads, one second between samples",
    )
    parser.add_argument(
        "--json", action="store_true", help="Emit one JSON object per sample"
    )
    args = parser.parse_args(argv)
    if args.samples and not args.local:
        parser.error("--samples requires --local")
    source: Source = "local" if args.local else "synthetic"
    frames = local(args.samples or 1) if args.local else synthetic(args.scenario)
    failed = False
    for index, frame in enumerate(frames):
        if index and not args.json:
            print()
        print(
            json_line(frame, source) if args.json else render(frame, source), flush=True
        )
        if frame.diagnostic not in (Diagnostic.OK, Diagnostic.EMPTY):
            failed = True
    return int(failed)


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        sys.exit(130)
