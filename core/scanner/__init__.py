"""Offline classroom dataset. There is deliberately no device or file input."""

import re
from dataclasses import dataclass
from enum import StrEnum

from core.hardware import Band


class Auth(StrEnum):
    PSK = "WPA2"
    SAE = "WPA3"
    MIXED = "WPA2/WPA3"
    OPEN = "Open"
    UNKNOWN = "Unknown"


class Cipher(StrEnum):
    CCMP = "CCMP"
    TKIP = "TKIP"
    NONE = "None"
    UNKNOWN = "Unknown"


class PMF(StrEnum):
    REQUIRED = "Required"
    OPTIONAL = "Optional"
    DISABLED = "Disabled"
    UNKNOWN = "Unknown"


class Phy(StrEnum):
    N = "802.11n"
    AC = "802.11ac"
    AX = "802.11ax"
    BE = "802.11be"
    UNKNOWN = "Unknown"


class Generation(StrEnum):
    WIFI4 = "4"
    WIFI5 = "5"
    WIFI6 = "6"
    WIFI6E = "6E"
    WIFI7 = "7"
    UNKNOWN = "Unknown"


# Only the explicit channel centers in this scenario are accepted.
_CENTERS = {
    2412: (Band.GHZ2, 1),
    2437: (Band.GHZ2, 6),
    2462: (Band.GHZ2, 11),
    5180: (Band.GHZ5, 36),
    5220: (Band.GHZ5, 44),
    5745: (Band.GHZ5, 149),
    5955: (Band.GHZ6, 1),
    5975: (Band.GHZ6, 5),
}


def quality(rssi: int | None) -> int | None:
    """Bounded display heuristic from the legacy audit, independent of link speed."""
    return None if rssi is None else max(0, min(100, 2 * (rssi + 100)))


@dataclass(frozen=True, slots=True)
class Observation:
    ssid: str
    bssid: str
    mhz: int
    rssi: int | None
    auth: Auth
    cipher: Cipher
    pmf: PMF
    phy: Phy
    busy_pct: int | None

    def __post_init__(self) -> None:
        if not re.fullmatch(r"02:00:00:00:[0-9A-F]{2}:[0-9A-F]{2}", self.bssid):
            raise ValueError("outside_synthetic_namespace")
        if len(self.ssid.encode("utf-8")) > 32 or self.mhz not in _CENTERS:
            raise ValueError("invalid_fixture")
        for value, low, high in ((self.rssi, -127, 0), (self.busy_pct, 0, 100)):
            if value is not None and (
                type(value) is not int or not low <= value <= high
            ):
                raise ValueError("invalid_measurement")

    @property
    def band(self) -> Band:
        return _CENTERS[self.mhz][0]

    @property
    def channel(self) -> int:
        return _CENTERS[self.mhz][1]

    @property
    def generation(self) -> Generation:
        if self.phy is Phy.N and self.band in (Band.GHZ2, Band.GHZ5):
            return Generation.WIFI4
        if self.phy is Phy.AC and self.band is Band.GHZ5:
            return Generation.WIFI5
        if self.phy is Phy.AX:
            return Generation.WIFI6E if self.band is Band.GHZ6 else Generation.WIFI6
        if self.phy is Phy.BE:
            return Generation.WIFI7
        return Generation.UNKNOWN

    @property
    def findings(self) -> tuple[str, ...]:
        """Classify declared personal-mode settings only, never infer missing facts."""
        notes: list[str] = []
        if self.auth is Auth.UNKNOWN:
            notes.append("security_unknown")
        if self.auth is Auth.OPEN:
            notes.append("open")
        if self.auth is Auth.MIXED:
            notes.append("transition")
        if self.cipher is Cipher.TKIP:
            notes.append("legacy_cipher")
        if self.cipher is Cipher.UNKNOWN:
            notes.append("cipher_unknown")
        if self.pmf is PMF.UNKNOWN:
            notes.append("pmf_unknown")
        elif self.pmf is PMF.DISABLED:
            notes.append("pmf_disabled")
        if self.auth is Auth.SAE and self.pmf in (PMF.DISABLED, PMF.OPTIONAL):
            notes.append("pmf_required")
        if self.phy is Phy.UNKNOWN:
            notes.append("phy_unknown")
        elif self.generation is Generation.UNKNOWN:
            notes.append("band_phy_mismatch")
        return tuple(notes)


# Each series gives independent simulated busy time percentages by channel.
_BUSY: dict[int, tuple[int, ...]] = {
    2412: (23, 26, 32, 31, 20, 19, 24, 28),
    2437: (68, 70, 65, 58, 66, 79, 71, 74),
    2462: (32, 38, 39, 41, 38, 34, 32, 36),
    5180: (44, 50, 48, 53, 63, 61, 59, 54),
    5220: (18, 25, 24, 28, 33, 36, 32, 31),
    5745: (12, 18, 16, 14, 18, 24, 26, 22),
    5955: (8, 10, 16, 14, 10, 11, 12, 16),
    5975: (17, 14, 21, 24, 26, 29, 25, 24),
}


@dataclass(frozen=True, slots=True)
class _Fixture:
    name: str
    mhz: int
    auth: Auth
    cipher: Cipher
    pmf: PMF
    phy: Phy
    signal: tuple[int | None, ...]


_LAB = (
    _Fixture(
        "Aster Lab",
        5180,
        Auth.SAE,
        Cipher.CCMP,
        PMF.REQUIRED,
        Phy.AX,
        (-53, -56, -49, -46, -48, -51, -47, -44),
    ),
    _Fixture(
        "Aster Lab",
        2412,
        Auth.MIXED,
        Cipher.CCMP,
        PMF.OPTIONAL,
        Phy.AX,
        (-67, -65, -63, -65, -61, -60, -66, -64),
    ),
    _Fixture(
        "Maple Studio",
        2437,
        Auth.PSK,
        Cipher.TKIP,
        PMF.DISABLED,
        Phy.N,
        (-75, -74, -78, -72, -70, -76, -78, -80),
    ),
    _Fixture(
        "Juniper",
        5220,
        Auth.PSK,
        Cipher.CCMP,
        PMF.OPTIONAL,
        Phy.AC,
        (-60, -62, -63, -68, -63, -62, -59, -57),
    ),
    _Fixture(
        "آزمایشگاه",
        5955,
        Auth.SAE,
        Cipher.CCMP,
        PMF.REQUIRED,
        Phy.AX,
        (-44, -43, -48, -52, -58, -58, -54, -51),
    ),
    _Fixture(
        "Cedar / 7",
        5975,
        Auth.SAE,
        Cipher.CCMP,
        PMF.REQUIRED,
        Phy.BE,
        (-60, -59, -56, -57, -60, -56, -55, -52),
    ),
    _Fixture(
        "Atrium",
        2462,
        Auth.OPEN,
        Cipher.NONE,
        PMF.DISABLED,
        Phy.N,
        (-84, -83, None, -79, -75, -77, -80, -78),
    ),
    _Fixture(
        "", 5745, Auth.UNKNOWN, Cipher.UNKNOWN, PMF.UNKNOWN, Phy.UNKNOWN, (None,) * 8
    ),
    _Fixture(
        'Studio, "West"',
        2437,
        Auth.PSK,
        Cipher.CCMP,
        PMF.REQUIRED,
        Phy.N,
        (-62, -60, -64, -67, -70, -69, -68, -65),
    ),
    _Fixture(
        "Bücher",
        5180,
        Auth.MIXED,
        Cipher.CCMP,
        PMF.OPTIONAL,
        Phy.AC,
        (-68, -69, -65, -60, -58, -62, -65, -64),
    ),
)


class MockScanner:
    """Eight explicit frames at five-second intervals. No clock or I/O."""

    length = 8
    step_seconds = 5

    @classmethod
    def frame(cls, tick: int) -> tuple[Observation, ...]:
        if type(tick) is not int or not 0 <= tick < cls.length:
            raise ValueError("invalid_tick")
        return tuple(
            Observation(
                item.name,
                f"02:00:00:00:00:{index:02X}",
                item.mhz,
                item.signal[tick],
                item.auth,
                item.cipher,
                item.pmf,
                item.phy,
                _BUSY[item.mhz][tick],
            )
            for index, item in enumerate(_LAB, 1)
        )
