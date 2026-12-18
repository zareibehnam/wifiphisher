"""Portable sysfs fixtures. Never read the host's network configuration."""

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from core.hardware import Diagnostic, Inventory, Status
from core.hardware.linux import LinuxProvider


class LinuxTests(unittest.TestCase):
    def setUp(self) -> None:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        self.net = root / "net"
        self.ids = root / "ids"
        self.net.mkdir()
        self.ids.mkdir()
        self.provider = LinuxProvider(self.net, self.ids)
        self.inventory = Inventory(self.provider)

    def radio(self, name: str, phy: str = "phy1") -> Path:
        entry = self.net / name
        entry.mkdir()
        (entry / "phy80211").symlink_to("../../ieee80211/" + phy)
        (entry / "operstate").write_text("up\n")
        (entry / "device").mkdir()
        (entry / "device/driver").symlink_to("../../drivers/demo")
        return entry

    def test_empty_and_wired_only(self) -> None:
        self.assertEqual(self.inventory.refresh().diagnostic, Diagnostic.EMPTY)
        (self.net / "wlan0").mkdir()
        (self.net / "lo").mkdir()
        self.assertEqual(self.inventory.refresh().diagnostic, Diagnostic.EMPTY)

    def test_multiple_sorted_read_only_and_nonstandard_names(self) -> None:
        one = self.radio("zeta")
        (one / "operstate").write_text("dormant\n")
        (one / "address").write_text("sensitive")
        (one / "device/serial").write_text("sensitive")
        two = self.net / "alpha"
        (two / "wireless").mkdir(parents=True)
        (two / "operstate").write_text("down")
        report = self.inventory.refresh()
        self.assertEqual([a.name for a in report.adapters], ["alpha", "zeta"])
        a, b = report.adapters
        self.assertIsNone(a.driver)
        self.assertEqual(a.status, Status.DOWN)
        self.assertEqual(b.driver, "demo")
        self.assertEqual(b.status, Status.DORMANT)
        self.assertNotIn("sensitive", repr(report))
        self.assertEqual((one / "operstate").read_text(), "dormant\n")

    def test_unsupported_fields_are_unknown(self) -> None:
        radio = self.radio("local")
        (radio / "operstate").write_text("unexpected")
        (radio / "device/modalias").write_text("usb:vzzzzpABCDprivate")
        adapter = self.provider.read()[0]
        self.assertIsNone(adapter.chipset)
        self.assertIsNone(adapter.model_id)
        self.assertIs(adapter.status, Status.UNKNOWN)
        self.assertIsNone(adapter.monitor)

    def test_pci_usb_catalog_and_no_guessed_chipset(self) -> None:
        for index, (bus, alias) in enumerate(
            (
                ("pci", "pci:v0000ABC0d0000DE12sv00000000"),
                ("usb", "usb:vABC0pDE12d0100"),
            )
        ):
            entry = self.radio(bus, f"phy{index}")
            (entry / "device/modalias").write_text(alias)
            (self.ids / f"{bus}.ids").write_text(
                "0000  Wrong vendor\n\tde12  Wrong model\nabc0  Example\n"
                "\t0001  Other\n\t\tabc0 de12  Subsystem\n\tde12  Lab model\n"
            )
        for adapter in self.provider.read():
            self.assertEqual(adapter.model_id, f"{adapter.name}:abc0:de12")
            self.assertEqual(adapter.chipset, "Lab model")
        (self.ids / "pci.ids").unlink()
        self.assertIsNone(self.provider.read()[0].chipset)
        self.assertEqual(self.provider.read()[0].model_id, "pci:abc0:de12")

    def test_missing_tree_is_unavailable_not_removal(self) -> None:
        self.radio("test0")
        self.inventory.refresh()
        archived = self.net.rename(self.net.with_name("offline"))
        result = self.inventory.refresh()
        self.assertIs(result.diagnostic, Diagnostic.UNAVAILABLE)
        self.assertFalse(result.removed)
        self.net.mkdir()
        self.assertEqual(self.inventory.refresh().removed, ("test0",))
        self.net.rmdir()
        archived.rename(self.net)
        self.assertEqual(self.inventory.refresh().adapters[0].name, "test0")

    def test_access_denied(self) -> None:
        with patch.object(Path, "iterdir", side_effect=PermissionError("private")):
            result = self.inventory.refresh()
        self.assertEqual(result.diagnostic, Diagnostic.PERMISSION_DENIED)
        self.assertNotIn("private", repr(result))

    def test_disappearance_during_read_is_inconclusive(self) -> None:
        entry = self.radio("test0")
        self.inventory.refresh()
        original = Path.read_text

        def vanish(path: Path, *, encoding: str) -> str:
            if path.name == "operstate":
                entry.rename(self.net.parent / "gone")
                raise FileNotFoundError
            return original(path, encoding=encoding)

        with patch.object(Path, "read_text", vanish):
            result = self.inventory.refresh()
        self.assertEqual(result.diagnostic, Diagnostic.UNAVAILABLE)
        self.assertFalse(result.removed)
        self.assertEqual(self.inventory.refresh().removed, ("test0",))
