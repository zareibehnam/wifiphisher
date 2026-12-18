# Wifiphisher 2.0.0 • Development branch

This branch is building a local Kali Linux desktop application for defensive
wireless analysis and offline education. No desktop installer is available yet.
Training uses fictional identities and fixed choices. See [Security](SECURITY.md).

## Verify this checkout

Use a full clone of `v2-development` with Python 3.12+ and Git. From the root
run these commands as an ordinary user. No wireless adapter is required.

```sh
python3 -m scripts.baseline
python3 -m unittest discover -s tests/unit
```

The [audit](docs/AUDIT.md) inventories the original source without executing it.
The legacy installer, command line, pages and data remain in the history and
checkout for review. Do not run them to install or test v2.

## Try the hardware inventory with fictional data

Run `python3 -S -m scripts.demo` to print a JSON snapshot of two mock
adapters. The output is marked synthetic. A null flag means unknown.
There is no device access in this demo. Physical validation uses a separate
[checklist](tests/hardware/README.md).

## Development guide

| Need | Start here |
| --- | --- |
| Resume a session | [Working agreement](AGENTS.md) · [Session history](PROGRESS.md) · [Next steps](NEXT_STEPS.md) |
| Track scope and acceptance | [Backlog](TODO.md) · [Decisions](ARCHITECTURE.md) |
| Submit or verify a change | [Contributing](CONTRIBUTING.md) · [Test evidence](TEST_REPORT.md) · [Changes](CHANGELOG.md) |

## Credits and license

Based on [Wifiphisher](https://github.com/wifiphisher/wifiphisher) and the
work of its [contributors](https://github.com/wifiphisher/wifiphisher/graphs/contributors),
from an idea by [Dan McInerney](https://github.com/DanMcInerney) in 2015.
Modified for the defensive v2 project on 2026-12-18.
Distributed under [GNU GPL version 3](LICENSE.txt), without warranty.
