"""Offline behavior of the v2 service contracts."""

import json
import subprocess
import sys
import unittest

from core import VERSION, Settings, health
from core.events import CoreError, Event, Events


class ContractTests(unittest.TestCase):
    def test_import_needs_no_site_packages_or_legacy_modules(self) -> None:
        subprocess.run(
            [
                sys.executable,
                "-S",
                "-c",
                "import sys, core, core.events, core.runtime; assert not any(name.split('.')[0] == 'wifiphisher' for name in sys.modules)",
            ],
            check=True,
        )

    def test_settings(self) -> None:
        self.assertTrue(Settings.parse({}).offline)
        self.assertEqual(Settings.parse({"timeout_seconds": 30}).timeout_seconds, 30)
        for data in (
            {"offline": False},
            {"secret": "example"},
            {"timeout_seconds": 0},
            {"timeout_seconds": True},
            {"timeout_seconds": 31},
            {"timeout_seconds": "3"},
        ):
            with self.subTest(data=data), self.assertRaises((ValueError, TypeError)):
                Settings.parse(data)

    def test_health(self) -> None:
        self.assertEqual(VERSION, "2.0.0")
        self.assertTrue(health(python=(3, 12), sqlite=lambda: True).ready)
        self.assertFalse(health(python=(3, 11), sqlite=lambda: True).ready)
        self.assertFalse(health(sqlite=lambda: False).ready)
        self.assertEqual(health().version, VERSION)

    def test_broken_probe_is_unavailable(self) -> None:
        def broken() -> bool:
            raise OSError("private")

        report = health(sqlite=broken)
        self.assertFalse(report.sqlite)
        self.assertNotIn("private", repr(report))

    def test_subscribers_are_ordered_and_isolated(self) -> None:
        events = Events()
        calls: list[int] = []

        def broken(event: Event) -> None:
            calls.append(1)
            raise RuntimeError("private")

        remove = events.subscribe(broken)
        events.subscribe(lambda event: calls.append(2))
        with self.assertLogs("v2.core", level="INFO") as logs:
            events.emit(Event.STARTED)
            remove()
            remove()
            events.emit(Event.STOPPED)
        self.assertEqual(calls, [1, 2, 2])
        self.assertNotIn("private", str(logs.output))
        self.assertEqual(
            [json.loads(r.getMessage())["event"] for r in logs.records],
            ["started", "subscriber_failed", "stopped"],
        )

    def test_fixed_error_codes(self) -> None:
        self.assertEqual(str(CoreError(Event.START_FAILED)), "start_failed")
        with self.assertRaises(TypeError):
            Events().emit("private")  # type: ignore[arg-type]
