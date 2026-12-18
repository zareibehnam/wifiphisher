"""Portable service contracts for the local v2 application."""

import sys
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from typing import Protocol

VERSION = "2.0.0"


@dataclass(frozen=True, slots=True)
class Settings:
    """Only offline operation is supported. Timeouts apply per operation."""

    offline: bool = True
    timeout_seconds: int = 5

    def __post_init__(self) -> None:
        if self.offline is not True:
            raise ValueError("offline_required")
        if type(self.timeout_seconds) is not int or not 1 <= self.timeout_seconds <= 30:
            raise ValueError("invalid_timeout")

    @classmethod
    def parse(cls, values: Mapping[str, object]) -> "Settings":
        if values.keys() - {"offline", "timeout_seconds"}:
            raise ValueError("unknown_setting")
        timeout = values.get("timeout_seconds", 5)
        if not isinstance(timeout, int):
            raise TypeError("invalid_timeout")
        return cls(offline=values.get("offline", True) is True, timeout_seconds=timeout)


class Service(Protocol):
    """Stop must tolerate partial startup. Both methods must honor cancellation."""

    async def start(self, settings: Settings) -> None: ...
    async def stop(self) -> None: ...


@dataclass(frozen=True, slots=True)
class Health:
    """Portable core prerequisites, independent of OS and radio support."""

    python: bool
    sqlite: bool
    version: str = VERSION

    @property
    def ready(self) -> bool:
        return self.python and self.sqlite


def _sqlite_available() -> bool:
    import sqlite3

    return bool(sqlite3.sqlite_version)


def health(
    *,
    python: tuple[int, int] = sys.version_info[:2],
    sqlite: Callable[[], bool] = _sqlite_available,
) -> Health:
    """Check interpreter and optional storage support without opening a database."""
    try:
        available = sqlite() is True
    except Exception:  # noqa: BLE001 - probes fail closed without leaking exception data.
        available = False
    return Health(python >= (3, 12), available)
