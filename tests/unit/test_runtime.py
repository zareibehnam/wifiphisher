"""Lifecycle and cleanup tests using cooperative synthetic services only."""

import asyncio
import unittest

from core import Health, Settings
from core.events import CoreError, Event, Events
from core.runtime import Runtime


class Fake:
    def __init__(self, trace: list[str], name: str, fail: str = "") -> None:
        self.trace = trace
        self.name = name
        self.fail = fail
        self.waiting = asyncio.Event()
        self.resume = asyncio.Event()

    async def start(self, settings: Settings) -> None:
        self.trace.append(f"start {self.name} {settings.timeout_seconds}")
        await self._act("start")

    async def stop(self) -> None:
        self.trace.append(f"stop {self.name}")
        await self._act("stop")

    async def _act(self, step: str) -> None:
        if self.fail == step:
            raise RuntimeError("private")
        if self.fail == "wait_" + step:
            self.waiting.set()
            await self.resume.wait()


class RuntimeTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self) -> None:
        self.trace: list[str] = []
        self.first = Fake(self.trace, "one")
        self.last = Fake(self.trace, "two")
        self.events = Events()
        self.seen: list[Event] = []
        self.events.subscribe(self.seen.append)
        self.runtime = Runtime(
            [self.first, self.last],
            settings=Settings(timeout_seconds=1),
            events=self.events,
            probe=lambda: Health(True, True),
        )

    async def test_order_and_repeat_stop(self) -> None:
        await self.runtime.start()
        with self.assertRaisesRegex(CoreError, "invalid_state"):
            await self.runtime.start()
        await asyncio.gather(self.runtime.stop(), self.runtime.stop())
        await self.runtime.stop()
        self.assertEqual(self.seen, [Event.STARTED, Event.STOPPED])
        self.assertEqual(
            self.trace, ["start one 1", "start two 1", "stop two", "stop one"]
        )

    async def test_health_precedes_resources(self) -> None:
        runtime = Runtime([self.first], probe=lambda: Health(True, False))
        with (
            self.assertLogs("v2.core"),
            self.assertRaisesRegex(CoreError, "unavailable"),
        ):
            await runtime.start()
        self.assertFalse(self.trace)

    async def test_partial_start_failure(self) -> None:
        self.last.fail = "start"
        with (
            self.assertLogs("v2.core") as logs,
            self.assertRaisesRegex(CoreError, "start_failed"),
        ):
            await self.runtime.start()
        self.assertNotIn("private", str(logs.output))
        self.assertEqual(self.trace[-2:], ["stop two", "stop one"])
        self.assertNotIn(Event.STARTED, self.seen)

    async def test_cancel_start_rolls_back(self) -> None:
        self.last.fail = "wait_start"
        starting = asyncio.create_task(self.runtime.start())
        await asyncio.wait_for(self.last.waiting.wait(), 1)
        starting.cancel()
        with self.assertRaises(asyncio.CancelledError):
            await starting
        self.assertEqual(self.trace[-2:], ["stop two", "stop one"])

    async def test_stop_failure_keeps_cleaning(self) -> None:
        self.last.fail = "stop"
        await self.runtime.start()
        with (
            self.assertLogs("v2.core"),
            self.assertRaisesRegex(CoreError, "stop_failed"),
        ):
            await self.runtime.stop()
        self.assertEqual(self.trace[-2:], ["stop two", "stop one"])
        self.assertEqual(self.seen[-1], Event.STOP_FAILED)

    async def test_timeout_keeps_cleaning(self) -> None:
        self.last.fail = "wait_stop"
        await self.runtime.start()
        with (
            self.assertLogs("v2.core"),
            self.assertRaisesRegex(CoreError, "stop_failed"),
        ):
            await self.runtime.stop()
        self.assertEqual(self.trace[-1], "stop one")

    async def test_cancel_stop_finishes_cleanup(self) -> None:
        self.last.fail = "wait_stop"
        await self.runtime.start()
        closing = asyncio.create_task(self.runtime.stop())
        await asyncio.wait_for(self.last.waiting.wait(), 1)
        closing.cancel()
        self.last.resume.set()
        with self.assertRaises(asyncio.CancelledError):
            await closing
        self.assertEqual(self.trace[-1], "stop one")

    async def test_workers_cancel_before_services(self) -> None:
        started = asyncio.Event()

        async def worker() -> None:
            started.set()
            try:
                await asyncio.Event().wait()
            finally:
                self.trace.append("worker done")

        with self.assertRaisesRegex(CoreError, "invalid_state"):
            self.runtime.spawn(worker)
        await self.runtime.start()
        task = self.runtime.spawn(worker)
        await asyncio.wait_for(started.wait(), 1)
        await self.runtime.stop()
        self.assertTrue(task.cancelled())
        self.assertEqual(self.trace[-3:], ["worker done", "stop two", "stop one"])
        with self.assertRaisesRegex(CoreError, "invalid_state"):
            self.runtime.spawn(worker)

    async def test_completion_and_error_translation(self) -> None:
        async def ok() -> None:
            self.trace.append("done")

        async def broken() -> None:
            raise RuntimeError("private")

        await self.runtime.start()
        await self.runtime.spawn(ok)
        with (
            self.assertLogs("v2.core") as logs,
            self.assertRaisesRegex(CoreError, "task_failed"),
        ):
            await self.runtime.spawn(broken)
        self.assertIn("done", self.trace)
        self.assertEqual(self.seen[-1], Event.TASK_FAILED)
        self.assertNotIn("private", str(logs.output))
        await self.runtime.stop()

    async def test_unresponsive_worker_defers_release(self) -> None:
        started = asyncio.Event()
        release = asyncio.Event()

        async def slow() -> None:
            started.set()
            try:
                await asyncio.Event().wait()
            except asyncio.CancelledError:
                await release.wait()

        await self.runtime.start()
        task = self.runtime.spawn(slow)
        await asyncio.wait_for(started.wait(), 1)
        with (
            self.assertLogs("v2.core"),
            self.assertRaisesRegex(CoreError, "stop_failed"),
        ):
            await self.runtime.stop()
        self.assertNotIn("stop one", self.trace)
        release.set()
        await task
        await self.runtime.stop()
        self.assertEqual(self.trace[-2:], ["stop two", "stop one"])

    async def test_rollback_preserves_primary_error(self) -> None:
        self.first.fail = "stop"
        self.last.fail = "start"
        with (
            self.assertLogs("v2.core"),
            self.assertRaisesRegex(CoreError, "start_failed"),
        ):
            await self.runtime.start()
        self.assertEqual(self.seen, [Event.START_FAILED, Event.STOP_FAILED])
