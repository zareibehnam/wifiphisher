"""Fixed local capability reports, never a live radio."""

import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch

from core.hardware import Band, Issue
from core.hardware.capabilities import parse, probe_local

FIXTURE = Path(__file__).resolve().parents[1] / "fixtures/hardware/capabilities.txt"


class CapabilitiesTests(unittest.TestCase):
    def setUp(self) -> None:
        self.radios = parse(FIXTURE.read_text())

    def test_scoped_exact_mode_names(self) -> None:
        first, second, third = (self.radios[f"phy{i}"] for i in (1, 2, 3))
        self.assertTrue(first.ap)
        self.assertFalse(first.monitor)
        self.assertFalse(second.ap)
        self.assertTrue(second.monitor)
        self.assertIsNone(third.ap)
        self.assertIsNone(third.monitor)

    def test_bands_restrictions_and_deduplication(self) -> None:
        channels = self.radios["phy1"].channels
        self.assertEqual(len(channels), 6)
        self.assertEqual(channels[0].number, channels[-1].number)
        self.assertEqual(channels[0].band, Band.GHZ2)
        self.assertEqual(channels[-1].band, Band.GHZ6)
        self.assertEqual(channels[3].frequency_mhz, 5260)
        self.assertTrue(channels[3].radar)
        self.assertTrue(channels[3].no_ir)
        self.assertTrue(channels[1].disabled)
        self.assertEqual(self.radios["phy3"].channels[0].band, Band.GHZ60)

    def test_invalid_and_unsupported_rows_are_not_invented(self) -> None:
        self.assertFalse(parse("invalid output\n* AP"))
        invalid = parse(
            "Wiphy test\nSupported interface modes:\nFrequencies:\n* 99999 MHz [999]\n* 2412 MHz [?]"
        )
        self.assertIsNone(invalid["test"].ap)
        self.assertFalse(invalid["test"].channels)
        self.assertEqual(invalid["test"].issue, Issue.PARTIAL)

    def test_duplicate_radio_block_is_ambiguous(self) -> None:
        report = "Wiphy demo\nSupported interface modes:\n * AP\nWiphy demo\nSupported interface modes:\n * monitor"
        self.assertIs(parse(report)["demo"].issue, Issue.INVALID_REPORT)
        self.assertIsNone(parse(report)["demo"].ap)

    def test_probe_is_a_single_bounded_local_query(self) -> None:
        with patch(
            "core.hardware.capabilities.subprocess.run",
            return_value=subprocess.CompletedProcess([], 0, b"result"),
        ) as run:
            self.assertEqual(probe_local(), "result")
        run.assert_called_once()
        self.assertEqual(run.call_args.args[0], ["/usr/sbin/iw", "list"])
        self.assertFalse(run.call_args.kwargs.get("shell", False))
        self.assertLessEqual(run.call_args.kwargs["timeout"], 5)
        self.assertEqual(run.call_args.kwargs["env"], {"LC_ALL": "C"})

    def test_failed_probe_discards_stdout(self) -> None:
        with (
            patch(
                "core.hardware.capabilities.subprocess.run",
                return_value=subprocess.CompletedProcess([], 1, b"private"),
            ),
            self.assertRaises(OSError) as exc,
        ):
            probe_local()
        self.assertNotIn("private", str(exc.exception))

    def test_bad_mode_line_prevents_negative_claims(self) -> None:
        radio = parse(
            "Wiphy sample\nSupported interface modes:\n * managed\n * AP???\nFrequencies:\n * 2412 MHz [1]"
        )["sample"]
        self.assertIsNone(radio.ap)
        self.assertIsNone(radio.monitor)
        self.assertEqual(len(radio.channels), 1)
        self.assertEqual(radio.issue, Issue.PARTIAL)

    def test_conflicting_frequency_fails_closed(self) -> None:
        radio = parse(
            "Wiphy sample\nFrequencies:\n * 2412 MHz [1]\n * 2412 MHz [1] (disabled)"
        )["sample"]
        self.assertFalse(radio.channels)
        self.assertEqual(radio.issue, Issue.INVALID_REPORT)
