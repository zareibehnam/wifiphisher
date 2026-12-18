import unittest
from dataclasses import replace

from core.defense import CAPTURE, LAB, ROAM, Monitor, Policy, read_capture
from core.scanner import PMF, Auth, Cipher


class DefenseTests(unittest.TestCase):
    def test_roam(self) -> None:
        history = Monitor(ROAM).review(ROAM, ())
        self.assertEqual([r.score for r in history], [0, 0])
        self.assertTrue(all(r.duplicate and not r.alert for r in history))

    def test_suspicious(self) -> None:
        rows = Monitor(ROAM).review(LAB, read_capture(CAPTURE))
        self.assertEqual([r.alert for r in rows], [True, False, True, False])
        self.assertIn("possible_twin", rows[2].reasons)
        self.assertIn("possible_rogue", rows[2].reasons)
        self.assertTrue(rows[2].remediation)
        self.assertFalse(rows[3].duplicate)

    def test_threshold(self) -> None:
        for score, alert in [(39, True), (40, True), (41, False)]:
            m = Monitor(ROAM, Policy(score, 3, 10))
            self.assertEqual(m.review(ROAM, read_capture(CAPTURE))[0].alert, alert)

    def test_window(self) -> None:
        events = read_capture(CAPTURE)
        for span, expected in [(9, 2), (10, 3)]:
            self.assertEqual(
                Monitor(ROAM, Policy(window=span)).review(ROAM, events)[0].peak,
                expected,
            )

    def test_suppression(self) -> None:
        m = Monitor(ROAM, Policy(muted=frozenset({(1, "deauth_burst")})))
        for _ in range(70):
            m.review(ROAM, read_capture(CAPTURE))
        self.assertEqual(len(m.history), 100)
        self.assertEqual(m.history[-2].muted, ("deauth_burst",))
        self.assertFalse(m.history[-2].alert)
        self.assertTrue(m.review((replace(ROAM[0], auth=Auth.OPEN),), ())[0].alert)

    def test_unknown(self) -> None:
        obs = replace(
            ROAM[0], auth=Auth.UNKNOWN, pmf=PMF.UNKNOWN, cipher=Cipher.UNKNOWN
        )
        self.assertEqual(Monitor(ROAM).review((obs,), ())[0].score, 0)

    def test_invalid(self) -> None:
        for args in [(0, 3, 10), (101, 3, 10), (40, 0, 10), (40, 3, -1)]:
            with self.assertRaises(ValueError):
                Policy(*args)
        with self.assertRaises(ValueError):
            Monitor(ROAM + ROAM)


class CaptureTests(unittest.TestCase):
    def test_reject(self) -> None:
        from core.defense import HEADER, LIMIT, RECORD

        for data in (
            b"",
            HEADER,
            CAPTURE[:-1],
            b"X" + CAPTURE[1:],
            CAPTURE + b"secret",
            CAPTURE + bytes(LIMIT),
            *(
                CAPTURE + RECORD.pack(*fields)
                for fields in [
                    (9, 0, 2, 2, 1, 1),
                    (11, 1, 2, 2, 1, 1),
                    (11, 0, 3, 2, 1, 1),
                    (11, 0, 2, 3, 1, 1),
                    (11, 0, 2, 2, 0, 1),
                    (11, 0, 2, 2, 1, 2),
                ]
            ),
        ):
            with self.assertRaises(ValueError):
                read_capture(data)

    def test_limit(self) -> None:
        from core.defense import HEADER, RECORD

        self.assertEqual(
            len(read_capture(HEADER + RECORD.pack(1, 0, 2, 2, 1, 0) * 4096)), 4096
        )

    def test_export(self) -> None:
        import json
        import subprocess
        import sys
        import tempfile
        from pathlib import Path

        from core.defense import LIMIT

        with tempfile.TemporaryDirectory() as root:
            path = Path(root) / "lab.pcap"
            cmd = [sys.executable, "-S", "-m", "scripts.defense", "--pcap", str(path)]
            path.write_bytes(CAPTURE)
            doc = json.loads(subprocess.check_output(cmd))
            self.assertEqual(set(doc["events"][0]), {"kind", "ap", "second"})
            self.assertEqual(len(doc["events"]), 4)
            for data in (CAPTURE + b"secret", bytes(LIMIT + 1)):
                path.write_bytes(data)
                proc = subprocess.run(cmd, capture_output=True, check=False)
                self.assertEqual(proc.returncode, 2)
                self.assertFalse(proc.stdout)
                self.assertNotIn(b"secret", proc.stderr)

    def test_same_security(self) -> None:
        copy = replace(ROAM[0], bssid=LAB[2].bssid)
        r = Monitor(ROAM).review((*ROAM, copy), ())[-1]
        self.assertEqual(r.reasons, {"possible_rogue": 25})
        self.assertFalse(r.alert)

    def test_downgrade(self) -> None:
        for obs in (
            replace(ROAM[0], auth=Auth.MIXED),
            replace(ROAM[0], pmf=PMF.OPTIONAL),
            replace(ROAM[0], cipher=Cipher.TKIP),
        ):
            r = Monitor(ROAM).review((obs,), ())[0]
            self.assertIn("downgrade", r.reasons)
            self.assertNotIn("possible_twin", r.reasons)
