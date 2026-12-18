"""Offline diagnostic output, source labels and command boundaries."""

import contextlib
import io
import json
import unittest
from unittest.mock import patch

from core.hardware import (
    Adapter,
    Band,
    Channel,
    Diagnostic,
    Issue,
    MockProvider,
    Snapshot,
    Status,
)
from core.hardware.diagnostics import findings, render
from scripts.hardware import main


class ReportTests(unittest.TestCase):
    def test_unknown_is_distinct_from_unsupported(self) -> None:
        unknown = Adapter("one", issue=Issue.MISSING_IW)
        limited = Adapter("two", ap=False, monitor=False)
        self.assertIn("missing_iw", findings(unknown))
        self.assertNotIn("ap_not_listed", findings(unknown))
        self.assertIn("ap_not_listed", findings(limited))
        self.assertIn("monitor_not_listed", findings(limited))

    def test_disabled_frequencies_never_imply_support_for_operation(self) -> None:
        radio = Adapter("demo", channels=(Channel(Band.GHZ5, 36, 5180, disabled=True),))
        self.assertIn("all_channels_disabled", findings(radio))
        self.assertNotIn("all_channels_disabled", findings(Adapter("unknown")))
        self.assertIn(
            "36 (disabled)", render(Snapshot(Diagnostic.OK, (radio,)), "synthetic")
        )

    def test_readable_restrictions_and_terminal_safety(self) -> None:
        radio = Adapter(
            "test\033[31m",
            Status.UP,
            driver="demo\nprivate",
            channels=(Channel(Band.GHZ5, 52, 5260, no_ir=True, radar=True),),
        )
        output = render(
            Snapshot(Diagnostic.OK, (radio,), ("old\033[31m",)), "synthetic"
        )
        self.assertIn("52 (no IR, radar)", output)
        self.assertIn("5 GHz", output)
        self.assertNotIn("\033", output)
        self.assertNotIn("\nprivate", output)

    def test_diagnostics_cover_all_failure_states(self) -> None:
        for code in Diagnostic:
            self.assertIn(code.value, render(Snapshot(code), "synthetic"))
        for issue in Issue:
            report = Snapshot(Diagnostic.OK, (Adapter("demo", issue=issue),))
            self.assertIn(issue.value, render(report, "synthetic"))


class HardwareCommandTests(unittest.TestCase):
    def run_command(self, *args: str) -> tuple[int, str]:
        stdout = io.StringIO()
        with contextlib.redirect_stdout(stdout):
            code = main(list(args))
        return code, stdout.getvalue()

    def test_synthetic_default_has_no_local_provider(self) -> None:
        with patch("scripts.hardware.LinuxProvider", side_effect=AssertionError):
            code, text = self.run_command()
        self.assertEqual(code, 0)
        self.assertIn("synthetic", text)
        self.assertIn("2.4 GHz", text)
        self.assertIn("unknown", text)

    def test_replay_unplug_and_recovery(self) -> None:
        code, text = self.run_command("--scenario", "reconnect", "--json")
        frames = [json.loads(line) for line in text.splitlines()]
        self.assertEqual(code, 0)
        self.assertEqual([f["removed"] for f in frames], [[], ["Nova"], []])
        self.assertEqual(frames[0], frames[-1])
        self.assertEqual(frames[0]["source"], "synthetic")
        self.assertIn("5 GHz", frames[0]["adapters"][0]["bands"])
        self.assertIsNone(frames[0]["adapters"][1]["monitor"])

    def test_missing_tool_and_no_device(self) -> None:
        _, text = self.run_command("--scenario", "missing-iw", "--json")
        adapter = json.loads(text)["adapters"][0]
        self.assertIn("missing_iw", adapter["findings"])
        self.assertIsNone(adapter["ap"])
        code, text = self.run_command("--scenario", "empty", "--json")
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(text)["diagnostic"], "empty")

    def test_local_requires_linux(self) -> None:
        with (
            patch("scripts.hardware.sys.platform", "darwin"),
            patch("scripts.hardware.LinuxProvider", side_effect=AssertionError),
        ):
            code, text = self.run_command("--local", "--json")
        self.assertEqual(code, 1)
        self.assertEqual(json.loads(text)["diagnostic"], "unsupported_platform")

    def test_injected_linux_read_and_retry(self) -> None:
        fake = MockProvider((Adapter("sample"),))
        with (
            patch("scripts.hardware.sys.platform", "linux"),
            patch("scripts.hardware.LinuxProvider", return_value=fake),
            patch("scripts.hardware.time.sleep") as wait,
        ):
            code, text = self.run_command("--local", "--samples", "2", "--json")
        wait.assert_called_once_with(1)
        self.assertEqual(code, 0)
        self.assertEqual(len(text.splitlines()), 2)
        self.assertEqual(json.loads(text.splitlines()[0])["source"], "local")

    def test_invalid_combinations(self) -> None:
        for args in (
            ["--samples", "2"],
            ["--local", "--samples", "0"],
            ["--local", "--samples", "11"],
            ["--local", "--scenario", "empty"],
        ):
            with (
                self.subTest(args=args),
                contextlib.redirect_stderr(io.StringIO()),
                self.assertRaises(SystemExit) as exc,
            ):
                self.run_command(*args)
            self.assertEqual(exc.exception.code, 2)
