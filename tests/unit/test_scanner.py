"""Synthetic scenario and defensive interpretation checks."""

import unittest
from dataclasses import replace
from unittest.mock import patch

from core.hardware import Band
from core.scanner import PMF, Auth, Cipher, Generation, MockScanner, Phy, quality


class ScannerTests(unittest.TestCase):
    def setUp(self) -> None:
        self.scanner = MockScanner()
        self.rows = self.scanner.frame(0)

    def test_repeatable_no_external_access(self) -> None:
        with (
            patch("socket.socket", side_effect=AssertionError),
            patch("subprocess.Popen", side_effect=AssertionError),
        ):
            for tick in range(self.scanner.length):
                rows = self.scanner.frame(tick)
                self.assertEqual(rows, MockScanner().frame(tick))
                self.assertEqual(len({r.bssid for r in rows}), len(rows))
                self.assertTrue(all(r.bssid.startswith("02:00:00:00:") for r in rows))
        self.assertNotEqual(self.rows, self.scanner.frame(1))
        self.assertIn("", [r.ssid for r in self.rows])
        self.assertLess(len({r.ssid for r in self.rows}), len(self.rows))

    def test_tick_bounds(self) -> None:
        for tick in (-1, True, self.scanner.length):
            with self.assertRaises(ValueError):
                self.scanner.frame(tick)

    def test_quality_clamps_and_keeps_unknown(self) -> None:
        self.assertEqual(
            [quality(n) for n in (-120, -100, -75, -50, -20, None)],
            [0, 0, 50, 100, 100, None],
        )

    def test_simulation_boundary(self) -> None:
        row = self.rows[0]
        with self.assertRaises(ValueError):
            replace(row, bssid="00:11:22:33:44:55")
        with self.assertRaises(ValueError):
            replace(row, ssid="x" * 33)
        with self.assertRaises(ValueError):
            replace(row, rssi=3)
        with self.assertRaises(ValueError):
            replace(row, busy_pct=101)

    def test_generations_and_unknown(self) -> None:
        self.assertEqual({r.generation for r in self.rows}, set(Generation))
        for r in self.rows:
            if r.generation is Generation.WIFI6E:
                self.assertEqual(r.band, Band.GHZ6)
                self.assertEqual(r.phy, Phy.AX)
            if r.generation is Generation.WIFI7:
                self.assertEqual(r.phy, Phy.BE)
        six = next(r for r in self.rows if r.band == Band.GHZ6)
        mismatch = replace(six, phy=Phy.AC)
        self.assertEqual(mismatch.generation, Generation.UNKNOWN)
        self.assertIn("band_phy_mismatch", mismatch.findings)
        self.assertEqual(replace(six, phy=Phy.UNKNOWN).generation, Generation.UNKNOWN)

    def test_personal_security_profiles(self) -> None:
        self.assertEqual({r.auth for r in self.rows}, set(Auth))
        legacy = next(r for r in self.rows if r.cipher is Cipher.TKIP)
        self.assertIn("legacy_cipher", legacy.findings)
        mixed = next(r for r in self.rows if r.auth is Auth.MIXED)
        self.assertIn("transition", mixed.findings)
        self.assertNotIn("pmf_required", mixed.findings)
        wpa3 = next(r for r in self.rows if r.auth is Auth.SAE)
        self.assertFalse(wpa3.findings)
        self.assertIn("pmf_required", replace(wpa3, pmf=PMF.OPTIONAL).findings)
        self.assertIn("pmf_unknown", replace(wpa3, pmf=PMF.UNKNOWN).findings)
        self.assertIn("pmf_disabled", replace(legacy, pmf=PMF.DISABLED).findings)
        unknown = next(r for r in self.rows if r.auth is Auth.UNKNOWN)
        self.assertIn("security_unknown", unknown.findings)
        self.assertNotIn("open", unknown.findings)
