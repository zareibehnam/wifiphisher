"""Offline reporting and export integrity."""

import contextlib
import csv
import io
import json
import unittest
from dataclasses import replace
from unittest.mock import patch

from core.scanner.exports import as_csv, as_json, as_text, decode_label
from core.scanner.selection import Query, select
from scripts.scanner import main


class ExportTests(unittest.TestCase):
    def setUp(self) -> None:
        self.result = select(Query())

    def test_json_round_trip(self) -> None:
        data = json.loads(as_json(self.result))
        self.assertEqual(data["source"], "synthetic")
        self.assertEqual(data["seconds"], list(range(0, 40, 5)))
        self.assertEqual(sum(c["networks"] for c in data["channels"]), 10)
        for row, raw in zip(self.result.rows, data["networks"], strict=True):
            self.assertEqual(raw["ssid"], row.ssid)
            self.assertEqual(raw["history_dbm"], list(self.result.history(row)))
            self.assertEqual(raw["security"], row.auth)
            self.assertEqual(raw["generation"], row.generation)
        self.assertIsNone(data["networks"][-1]["quality_pct"])

    def test_csv_unicode_quotes_and_history(self) -> None:
        rows = list(csv.DictReader(io.StringIO(as_csv(self.result))))
        for item, raw in zip(self.result.rows, rows, strict=True):
            self.assertEqual(decode_label(raw["ssid"]), item.ssid)
            self.assertEqual(raw["bssid"], item.bssid)
            self.assertEqual(raw["source"], "synthetic")
            self.assertEqual(
                json.loads(raw["history_dbm"]), list(self.result.history(item))
            )
            self.assertEqual(json.loads(raw["seconds"]), list(self.result.seconds))

    def test_csv_label_boundary(self) -> None:
        for label in (
            "=1+1",
            "+12",
            " -42",
            "@field",
            "\t=9",
            "\n+x",
            "text:test",
            "＝A1",
            "\ufeff=1",
            'x,"\n=1',
            "\x00=9",
        ):
            with self.subTest(label=label):
                row = replace(self.result.rows[0], ssid=label)
                result = replace(self.result, rows=(row,))
                records = list(csv.DictReader(io.StringIO(as_csv(result))))
                self.assertEqual(len(records), 1)
                self.assertNotIn(None, records[0])
                safe = records[0]["ssid"]
                self.assertTrue(safe.startswith("text:"))
                self.assertEqual(decode_label(safe), label)
                self.assertEqual(
                    json.loads(as_json(result))["networks"][0]["ssid"], label
                )

    def test_empty_formats(self) -> None:
        empty = select(Query(search="missing"))
        self.assertFalse(json.loads(as_json(empty))["channels"])
        reader = csv.DictReader(io.StringIO(as_csv(empty)))
        self.assertIn("bssid", reader.fieldnames or [])
        self.assertFalse(list(reader))
        self.assertIn("No matches", as_text(empty))

    def test_terminal_safety_and_gaps(self) -> None:
        row = replace(self.result.rows[0], ssid="demo\033[31m")
        output = as_text(replace(self.result, rows=(row,)))
        self.assertNotIn("\033", output)
        self.assertIn("synthetic", output)
        self.assertIn("5180", output)
        self.assertIn("74%", as_text(self.result))
        self.assertIn("hidden", as_text(self.result))

    def test_cli_is_offline_and_consistent(self) -> None:
        output = io.StringIO()
        with (
            contextlib.redirect_stdout(output),
            patch("socket.socket", side_effect=AssertionError),
            patch("subprocess.Popen", side_effect=AssertionError),
        ):
            self.assertEqual(
                main(
                    [
                        "--search",
                        "aster",
                        "--band",
                        "5",
                        "--security",
                        "WPA3",
                        "--start",
                        "3",
                        "--format",
                        "json",
                    ]
                ),
                0,
            )
        record = json.loads(output.getvalue())
        self.assertEqual(len(record["networks"]), 1)
        self.assertEqual(record["seconds"], [15, 20, 25, 30, 35])

    def test_no_external_source_or_invalid_range(self) -> None:
        for args in (
            ["--live"],
            ["--file", "anything"],
            ["--start", "3", "--end", "2"],
            ["--band", "7"],
        ):
            with (
                contextlib.redirect_stderr(io.StringIO()),
                self.assertRaises(SystemExit) as exc,
            ):
                main(args)
            self.assertEqual(exc.exception.code, 2)
