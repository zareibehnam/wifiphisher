"""Synchronous notifications on the owning event loop, with fixed log fields."""

import json
import logging
from collections.abc import Callable
from enum import StrEnum

from core import VERSION


class Event(StrEnum):
    STARTED = "started"
    STOPPED = "stopped"
    START_FAILED = "start_failed"
    STOP_FAILED = "stop_failed"
    TASK_FAILED = "task_failed"
    SUBSCRIBER_FAILED = "subscriber_failed"
    INVALID_STATE = "invalid_state"
    UNAVAILABLE = "unavailable"


class CoreError(Exception):
    """Boundary error with a stable, safe code for a local client."""

    def __init__(self, code: Event) -> None:
        self.code = code
        super().__init__(code.value)


def _record(event: Event) -> None:
    level = logging.INFO if event in (Event.STARTED, Event.STOPPED) else logging.ERROR
    logging.getLogger("v2.core").log(
        level, json.dumps({"event": event.value, "version": VERSION})
    )


class Events:
    """Callbacks run in subscription order. Changes apply to the next event."""

    def __init__(self) -> None:
        self._callbacks: dict[object, Callable[[Event], None]] = {}

    def subscribe(self, callback: Callable[[Event], None]) -> Callable[[], None]:
        key = object()
        self._callbacks[key] = callback

        def remove() -> None:
            self._callbacks.pop(key, None)

        return remove

    def emit(self, event: Event) -> None:
        if not isinstance(event, Event):
            raise TypeError("invalid_event")
        _record(event)
        for callback in tuple(self._callbacks.values()):
            try:
                callback(event)
            except Exception:  # noqa: BLE001 - isolate subscriber faults at this boundary.
                _record(Event.SUBSCRIBER_FAILED)
