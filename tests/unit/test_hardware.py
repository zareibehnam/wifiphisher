"""Inventory models never need a wireless adapter."""

import json
import subprocess
import sys
import unittest

from core.hardware import (
    Adapter,
    Band,
    Channel,
    Diagnostic,
    Inventory,
    MockProvider,
    Status,
)


class InventoryTests(unittest.TestCase):
    def setUp(self) -> None:
        self.radio = Adapter(
            "Luna",
            Status.UP,
            "fictional",
            "LabChip",
            (Channel(Band.GHZ2, 1), Channel(Band.GHZ6, 1)),
            True,
            False,
        )
        self.other = Adapter("Nova", Status.DOWN)
        self.provider = MockProvider((self.radio, self.other))
        self.inventory = Inventory(self.provider)

    def test_multiple_and_unknown(self) -> None:
        first, second = self.inventory.refresh().adapters
        self.assertEqual(first.driver, "fictional")
        self.assertEqual(first.chipset, "LabChip")
        self.assertEqual(len(set(first.channels)), 2)
        self.assertTrue(first.ap)
        self.assertFalse(first.monitor)
        self.assertIsNone(second.ap)
        self.assertIsNone(second.monitor)
        self.assertIsNone(second.chipset)
        self.assertEqual(second.status, Status.DOWN)

    def test_removal_reported_once_and_recovery(self) -> None:
        initial = self.inventory.refresh()
        self.provider.adapters = (self.other,)
        self.assertEqual(self.inventory.refresh().removed, ("Luna",))
        self.assertFalse(self.inventory.refresh().removed)
        self.provider.adapters = (self.radio, self.other)
        self.assertEqual(self.inventory.refresh(), initial)

    def test_empty_inventory(self) -> None:
        self.provider.adapters = ()
        self.assertEqual(self.inventory.refresh().diagnostic, Diagnostic.EMPTY)

    def test_failure_does_not_invent_unplug(self) -> None:
        self.inventory.refresh()
        self.provider.failure = Diagnostic.MISSING_DEPENDENCY
        self.assertEqual(
            self.inventory.refresh().diagnostic, Diagnostic.MISSING_DEPENDENCY
        )
        self.provider.failure = Diagnostic.UNAVAILABLE
        failure = self.inventory.refresh()
        self.assertFalse(failure.removed)
        self.assertFalse(failure.adapters)
        self.provider.failure = None
        self.provider.adapters = ()
        self.assertEqual(self.inventory.refresh().removed, ("Luna", "Nova"))

    def test_duplicate_identity_rejected_without_state_loss(self) -> None:
        self.inventory.refresh()
        self.provider.adapters = (self.radio, self.radio)
        self.assertEqual(self.inventory.refresh().diagnostic, Diagnostic.INVALID)
        self.provider.adapters = (self.other,)
        self.assertEqual(self.inventory.refresh().removed, ("Luna",))

    def test_demo_has_explicit_provenance(self) -> None:
        output = subprocess.check_output([sys.executable, "-S", "-m", "scripts.demo"])
        demo = json.loads(output)
        self.assertEqual(demo["source"], "synthetic")
        self.assertEqual(len(demo["adapters"]), 2)
        self.assertEqual(demo["diagnostic"], "ok")
