"""Explore a fixed synthetic Wi-Fi timeline offline."""

import argparse
import sys

from core.hardware import Band
from core.scanner import PMF, Auth, Generation
from core.scanner.exports import as_csv, as_json, as_text
from core.scanner.report import as_html
from core.scanner.selection import Query, Sort, select

_BANDS = {"2.4": Band.GHZ2, "5": Band.GHZ5, "6": Band.GHZ6}
_FORMATS = {"text": as_text, "json": as_json, "csv": as_csv, "html": as_html}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    parser.add_argument("--format", choices=_FORMATS, default="text")
    parser.add_argument(
        "--search", default="", help="SSID or synthetic identifier substring"
    )
    parser.add_argument(
        "--hidden", action="store_true", help="Show only the unnamed entry"
    )
    parser.add_argument("--band", choices=_BANDS)
    parser.add_argument("--channel", type=int)
    parser.add_argument("--security", type=Auth, choices=list(Auth))
    parser.add_argument("--pmf", type=PMF, choices=list(PMF))
    parser.add_argument("--generation", type=Generation, choices=list(Generation))
    parser.add_argument("--min-rssi", type=int, help="Minimum final RSSI in dBm")
    parser.add_argument(
        "--start", type=int, default=0, help="First frame, inclusive (0–7)"
    )
    parser.add_argument(
        "--end", type=int, default=7, help="Final frame, inclusive (0–7)"
    )
    parser.add_argument("--sort", type=Sort, choices=list(Sort), default=Sort.SSID)
    parser.add_argument("--descending", action="store_true")
    args = parser.parse_args(argv)
    try:
        query = Query(
            search=args.search,
            hidden=args.hidden,
            band=_BANDS.get(args.band),
            channel=args.channel,
            auth=args.security,
            pmf=args.pmf,
            generation=args.generation,
            min_rssi=args.min_rssi,
            start=args.start,
            end=args.end,
            sort=args.sort,
            descending=args.descending,
        )
    except ValueError as exc:
        parser.error(str(exc))
    sys.stdout.write(_FORMATS[args.format](select(query)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
