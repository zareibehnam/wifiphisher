"""One query produces aligned rows, histories and grouped summaries."""

import unicodedata
from collections import Counter
from dataclasses import dataclass
from enum import StrEnum

from core.hardware import Band
from core.scanner import PMF, Auth, Generation, MockScanner, Observation, quality


class Sort(StrEnum):
    SSID = "ssid"
    BSSID = "bssid"
    CHANNEL = "channel"
    FREQUENCY = "frequency"
    RSSI = "rssi"
    QUALITY = "quality"
    SECURITY = "security"
    BUSY = "busy"


def _fold(text: str) -> str:
    return unicodedata.normalize("NFC", text.strip().casefold())


@dataclass(frozen=True, slots=True)
class Query:
    search: str = ""
    band: Band | None = None
    channel: int | None = None
    auth: Auth | None = None
    pmf: PMF | None = None
    generation: Generation | None = None
    min_rssi: int | None = None
    hidden: bool = False
    start: int = 0
    end: int = MockScanner.length - 1
    sort: Sort = Sort.SSID
    descending: bool = False

    def __post_init__(self) -> None:
        if (
            type(self.start) is not int
            or type(self.end) is not int
            or not 0 <= self.start <= self.end < MockScanner.length
        ):
            raise ValueError("use an inclusive frame range from 0 to 7")
        if self.channel is not None and (
            type(self.channel) is not int or not 1 <= self.channel <= 233
        ):
            raise ValueError("channel must be between 1 and 233")
        if self.min_rssi is not None and (
            type(self.min_rssi) is not int or not -127 <= self.min_rssi <= 0
        ):
            raise ValueError("minimum RSSI must be between -127 and 0")

    def matches(self, row: Observation) -> bool:
        term = _fold(self.search)
        return (
            (term in _fold(row.ssid) or term in _fold(row.bssid))
            and (self.band is None or row.band == self.band)
            and (self.channel is None or row.channel == self.channel)
            and (self.auth is None or row.auth == self.auth)
            and (self.pmf is None or row.pmf == self.pmf)
            and (self.generation is None or row.generation == self.generation)
            and (
                self.min_rssi is None
                or (row.rssi is not None and row.rssi >= self.min_rssi)
            )
            and (not self.hidden or not row.ssid)
        )

    def key(self, row: Observation) -> str | int:
        match self.sort:
            case Sort.SSID:
                return _fold(row.ssid)
            case Sort.BSSID:
                return row.bssid
            case Sort.CHANNEL:
                return row.channel
            case Sort.FREQUENCY:
                return row.mhz
            case Sort.RSSI:
                return row.rssi if row.rssi is not None else -128
            case Sort.QUALITY:
                return quality(row.rssi) or 0
            case Sort.SECURITY:
                return row.auth.value
            case Sort.BUSY:
                return row.busy_pct or 0

    def missing(self, row: Observation) -> bool:
        return (
            (self.sort in (Sort.RSSI, Sort.QUALITY) and row.rssi is None)
            or (self.sort is Sort.BUSY and row.busy_pct is None)
            or (self.sort is Sort.SSID and not row.ssid)
            or (self.sort is Sort.SECURITY and row.auth is Auth.UNKNOWN)
        )


@dataclass(frozen=True, slots=True)
class Selection:
    rows: tuple[Observation, ...]
    seconds: tuple[int, ...]
    _signals: tuple[dict[str, int | None], ...]

    def history(self, row: Observation) -> tuple[int | None, ...]:
        return tuple(frame.get(row.bssid) for frame in self._signals)

    @property
    def frequencies(self) -> dict[int, int]:
        return dict(sorted(Counter(row.mhz for row in self.rows).items()))

    @property
    def utilization(self) -> dict[int, int | None]:
        # A channel's simulated busy time is common to all its members.
        return dict(sorted({row.mhz: row.busy_pct for row in self.rows}.items()))


def select(query: Query) -> Selection:
    """Filter the final frame and retain earlier samples of the same BSSIDs."""
    ticks = range(query.start, query.end + 1)
    rows = sorted(
        (r for r in MockScanner.frame(query.end) if query.matches(r)),
        key=lambda r: r.bssid,
    )
    rows.sort(key=query.key, reverse=query.descending)
    rows.sort(key=query.missing)
    ids = {row.bssid for row in rows}
    return Selection(
        tuple(rows),
        tuple(t * MockScanner.step_seconds for t in ticks),
        tuple(
            {r.bssid: r.rssi for r in MockScanner.frame(t) if r.bssid in ids}
            for t in ticks
        ),
    )
