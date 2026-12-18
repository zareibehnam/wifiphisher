"""Decode local hardware declarations. Never use surrounding network data."""

import re
import subprocess
from collections.abc import Callable
from dataclasses import dataclass, replace

from core.hardware import Adapter, Band, Channel, Issue


@dataclass(frozen=True, slots=True)
class Radio:
    modes: tuple[str, ...] = ()
    channels: tuple[Channel, ...] = ()
    issue: Issue | None = None

    @property
    def ap(self) -> bool | None:
        return "AP" in self.modes if self.modes else None

    @property
    def monitor(self) -> bool | None:
        return "monitor" in self.modes if self.modes else None


def probe_local() -> str:
    """Fixed Debian/Kali executable and arguments, once per inventory read."""
    completed = subprocess.run(
        ["/usr/sbin/iw", "list"],
        stdin=subprocess.DEVNULL,
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        env={"LC_ALL": "C"},
        timeout=3,
        check=False,
    )
    if completed.returncode:
        raise OSError("capability_query_failed")
    return completed.stdout.decode("utf-8", errors="replace")


def _band(mhz: int) -> Band | None:
    if 2400 <= mhz <= 2500:
        return Band.GHZ2
    if 4900 <= mhz < 5925:
        return Band.GHZ5
    if 5925 <= mhz <= 7125:
        return Band.GHZ6
    if 57000 <= mhz <= 71000:
        return Band.GHZ60
    return None


def _channel(row: str) -> Channel | None:
    match = re.fullmatch(r"(\d{4,5})(?:\.0+)?\s+MHz\s+\[(\d{1,3})\](.*)", row)
    if not match:
        return None
    mhz, number, flags = int(match[1]), int(match[2]), match[3].lower()
    band = _band(mhz)
    if band is None or not 1 <= number <= 255:
        return None
    return Channel(
        band,
        number,
        mhz,
        disabled="disabled" in flags,
        no_ir="no ir" in flags,
        radar="radar detection" in flags,
    )


def _radio(block: str) -> Radio:
    modes: dict[str, None] = {}
    channels: dict[int, Channel] = {}
    section = ""
    modes_malformed = False
    partial = False
    for raw in block.splitlines():
        line = raw.strip()
        if line in ("Supported interface modes:", "Frequencies:"):
            section = line
        elif line.startswith("* "):
            value = line[2:].strip()
            if section == "Supported interface modes:":
                if re.fullmatch(r"[a-zA-Z0-9 /_-]{1,48}", value):
                    modes[value] = None
                else:
                    modes_malformed = True
            elif section == "Frequencies:":
                channel = _channel(value)
                if channel is None or channel.frequency_mhz is None:
                    partial = True
                else:
                    previous = channels.setdefault(channel.frequency_mhz, channel)
                    if previous != channel:
                        return Radio(issue=Issue.INVALID_REPORT)
        elif line and not line.startswith("DFS "):
            section = ""
    if modes_malformed:
        # An incomplete mode list cannot establish lack of support.
        modes.clear()
    return Radio(
        tuple(modes),
        tuple(channels[k] for k in sorted(channels)),
        Issue.PARTIAL if partial or not modes or not channels else None,
    )


def parse(report: str) -> dict[str, Radio]:
    """Isolate Wiphy sections, including renamed radios. Never merge duplicates."""
    blocks = re.split(r"^Wiphy[ \t]+([^\r\n]+)\r?$", report, flags=re.MULTILINE)
    radios: dict[str, Radio] = {}
    for name, block in zip(blocks[1::2], blocks[2::2], strict=True):
        name = name.strip()
        radios[name] = (
            Radio(issue=Issue.INVALID_REPORT) if name in radios else _radio(block)
        )
    return radios


def describe_radios(
    adapters: tuple[Adapter, ...],
    phys: tuple[str | None, ...],
    probe: Callable[[], str],
) -> tuple[Adapter, ...]:
    """Preserve base interface records even if optional radio data is unavailable."""
    radios: dict[str, Radio] = {}
    issue = Issue.NO_RADIO_LINK
    if any(phys):
        try:
            radios = parse(probe())
            issue = Issue.RADIO_NOT_LISTED if radios else Issue.INVALID_REPORT
        except FileNotFoundError:
            issue = Issue.MISSING_IW
        except PermissionError:
            issue = Issue.PERMISSION_DENIED
        except (subprocess.TimeoutExpired, TimeoutError):
            issue = Issue.TIMEOUT
        except OSError:
            issue = Issue.PROBE_FAILED

    result = []
    for adapter, phy in zip(adapters, phys, strict=True):
        radio = radios.get(phy) if phy else None
        if radio is None:
            result.append(replace(adapter, issue=issue if phy else Issue.NO_RADIO_LINK))
        else:
            result.append(
                replace(
                    adapter,
                    modes=radio.modes,
                    channels=radio.channels,
                    ap=radio.ap,
                    monitor=radio.monitor,
                    issue=radio.issue,
                )
            )
    return tuple(result)
