"""Read-only inventory contracts and deterministic mock data."""

from dataclasses import dataclass
from enum import StrEnum
from typing import Protocol


class Band(StrEnum):
    GHZ2 = "2.4 GHz"
    GHZ5 = "5 GHz"
    GHZ6 = "6 GHz"
    GHZ60 = "60 GHz"


class Issue(StrEnum):
    NO_RADIO_LINK = "no_radio_link"
    MISSING_IW = "missing_iw"
    PERMISSION_DENIED = "permission_denied"
    TIMEOUT = "timeout"
    PROBE_FAILED = "probe_failed"
    INVALID_REPORT = "invalid_report"
    PARTIAL = "partial_report"
    RADIO_NOT_LISTED = "radio_not_listed"


class Status(StrEnum):
    UP = "up"
    DOWN = "down"
    DORMANT = "dormant"
    LOWER_LAYER_DOWN = "lowerlayerdown"
    TESTING = "testing"
    NOT_PRESENT = "notpresent"
    UNKNOWN = "unknown"


class Diagnostic(StrEnum):
    UNSUPPORTED_PLATFORM = "unsupported_platform"
    OK = "ok"
    EMPTY = "empty"
    MISSING_DEPENDENCY = "missing_dependency"
    UNAVAILABLE = "unavailable"
    INVALID = "invalid"
    PERMISSION_DENIED = "permission_denied"


@dataclass(frozen=True, slots=True)
class Channel:
    """Channel numbers can repeat across different frequency bands."""

    band: Band
    number: int
    frequency_mhz: int | None = None
    disabled: bool = False
    no_ir: bool = False
    radar: bool = False


@dataclass(frozen=True, slots=True)
class Adapter:
    """An absent capability value means the provider could not determine it."""

    name: str
    status: Status = Status.UNKNOWN
    driver: str | None = None
    chipset: str | None = None
    channels: tuple[Channel, ...] = ()
    ap: bool | None = None
    monitor: bool | None = None
    model_id: str | None = None
    modes: tuple[str, ...] = ()
    issue: Issue | None = None

    @property
    def bands(self) -> tuple[Band, ...]:
        return tuple(dict.fromkeys(channel.band for channel in self.channels))


@dataclass(frozen=True, slots=True)
class Snapshot:
    diagnostic: Diagnostic
    adapters: tuple[Adapter, ...] = ()
    removed: tuple[str, ...] = ()


class Provider(Protocol):
    """Report only local hardware metadata. Never change device state."""

    def read(self) -> tuple[Adapter, ...]: ...


@dataclass(slots=True)
class MockProvider:
    adapters: tuple[Adapter, ...] = ()
    failure: Diagnostic | None = None

    def read(self) -> tuple[Adapter, ...]:
        if self.failure is Diagnostic.MISSING_DEPENDENCY:
            raise ModuleNotFoundError
        if self.failure is Diagnostic.UNAVAILABLE:
            raise OSError
        if self.failure is not None:
            raise ValueError("invalid_mock_failure")
        return self.adapters


class Inventory:
    """Compare successful reads. An unavailable provider cannot confirm removal."""

    def __init__(self, provider: Provider) -> None:
        self._provider = provider
        self._previous: set[str] = set()

    def refresh(self) -> Snapshot:
        try:
            adapters = self._provider.read()
        except (ModuleNotFoundError, FileNotFoundError):
            return Snapshot(Diagnostic.MISSING_DEPENDENCY)
        except PermissionError:
            return Snapshot(Diagnostic.PERMISSION_DENIED)
        except OSError:
            return Snapshot(Diagnostic.UNAVAILABLE)
        names = {adapter.name for adapter in adapters}
        if len(names) != len(adapters) or any(not name.strip() for name in names):
            return Snapshot(Diagnostic.INVALID)
        missing = tuple(sorted(self._previous - names))
        self._previous = names
        return Snapshot(
            Diagnostic.OK if adapters else Diagnostic.EMPTY, adapters, missing
        )
