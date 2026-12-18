"""One application lifetime on a single asyncio event loop."""

import asyncio
from collections.abc import Awaitable, Callable, Iterable
from enum import Enum, auto

from core import Health, Service, Settings, health
from core.events import CoreError, Event, Events


class _State(Enum):
    NEW = auto()
    STARTING = auto()
    READY = auto()
    CLOSING = auto()
    CLOSED = auto()


class Runtime:
    """Own injected services and cooperative workers, never the event loop.

    Call start once. Cancel the startup task to abort during startup. The
    application owner calls stop, which concurrent callers may also await.
    """

    def __init__(
        self,
        services: Iterable[Service],
        *,
        settings: Settings | None = None,
        events: Events | None = None,
        probe: Callable[[], Health] = health,
    ) -> None:
        self.events = events if events is not None else Events()
        self._settings = settings if settings is not None else Settings()
        self._services = tuple(services)
        self._probe = probe
        self._owned: list[Service] = []
        self._workers: set[asyncio.Task[None]] = set()
        self._closing: asyncio.Task[None] | None = None
        self._state = _State.NEW

    async def start(self) -> None:
        if self._state is not _State.NEW:
            raise CoreError(Event.INVALID_STATE)
        self._state = _State.STARTING
        try:
            available = self._probe().ready
        except Exception:  # noqa: BLE001 - never disclose third-party probe errors.
            available = False
        if not available:
            self._state = _State.CLOSED
            self.events.emit(Event.UNAVAILABLE)
            raise CoreError(Event.UNAVAILABLE)
        try:
            for service in self._services:
                self._owned.append(service)
                async with asyncio.timeout(self._settings.timeout_seconds):
                    await service.start(self._settings)
        except asyncio.CancelledError:
            await self._rollback()
            raise
        except Exception:  # noqa: BLE001 - all startup faults require rollback.
            self.events.emit(Event.START_FAILED)
            await self._rollback()
            raise CoreError(Event.START_FAILED) from None
        self._state = _State.READY
        self.events.emit(Event.STARTED)

    async def _rollback(self) -> None:
        try:
            await self._close()
        except CoreError:
            # Cleanup recorded its own failure. Preserve the initiating error.
            return

    def spawn(self, work: Callable[[], Awaitable[None]]) -> asyncio.Task[None]:
        """Accept factories so rejected or immediately cancelled jobs leak no coroutine."""
        if self._state is not _State.READY:
            raise CoreError(Event.INVALID_STATE)
        task = asyncio.create_task(self._run(work))
        self._workers.add(task)
        task.add_done_callback(self._finished)
        return task

    async def _run(self, work: Callable[[], Awaitable[None]]) -> None:
        try:
            await work()
        except Exception:  # noqa: BLE001 - translate worker errors at the boundary.
            self.events.emit(Event.TASK_FAILED)
            raise CoreError(Event.TASK_FAILED) from None

    def _finished(self, task: asyncio.Task[None]) -> None:
        self._workers.discard(task)
        if not task.cancelled():
            task.exception()  # Already reported by _run, even for unobserved jobs.

    async def stop(self) -> None:
        if self._state is _State.STARTING or asyncio.current_task() in self._workers:
            raise CoreError(Event.INVALID_STATE)
        await self._close()

    async def _close(self) -> None:
        if self._closing is None:
            self._state = _State.CLOSING
            self._closing = asyncio.create_task(self._cleanup())
        closing = self._closing
        try:
            await asyncio.shield(closing)
        except asyncio.CancelledError:
            # A cancelled waiter must not abandon the resource owner.
            await asyncio.shield(closing)
            raise

    async def _cleanup(self) -> None:
        failed = False
        workers = tuple(self._workers)
        for task in workers:
            task.cancel()
        if workers:
            _, pending = await asyncio.wait(
                workers, timeout=self._settings.timeout_seconds
            )
            if pending:
                # A non-cooperative worker may still be using these services.
                # Remain closed to new work and allow the owner to retry stop.
                self._closing = None
                self.events.emit(Event.STOP_FAILED)
                raise CoreError(Event.STOP_FAILED)
        while self._owned:
            service = self._owned.pop()
            try:
                async with asyncio.timeout(self._settings.timeout_seconds):
                    await service.stop()
            except (Exception, asyncio.CancelledError):  # noqa: BLE001 - finish other releases.
                failed = True
        self._state = _State.CLOSED
        if failed:
            self.events.emit(Event.STOP_FAILED)
            raise CoreError(Event.STOP_FAILED)
        self.events.emit(Event.STOPPED)
