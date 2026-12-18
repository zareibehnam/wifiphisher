"""Regression checks for the immutable legacy inventory."""

import unittest

from scripts.baseline import inspect_python, inventory


class BaselineTests(unittest.TestCase):
    def test_source_never_executes(self) -> None:
        source = b"raise RuntimeError()\nclass Case:\n def test_one(self): pass"
        self.assertEqual(inspect_python("sample.py", source), 1)

    def test_syntax_error_visible(self) -> None:
        with self.assertRaises(SyntaxError):
            inspect_python("bad.py", b"def broken(")

    def test_pinned_inventory(self) -> None:
        result = inventory()
        self.assertEqual(result["tracked_files"], 136)
        self.assertEqual(result["commits"], 801)
        self.assertEqual(result["python_files"], 35)
        self.assertEqual(sum(result["test_definitions"].values()), 128)
        self.assertEqual(result["duplicate_data_groups"], 21)
        self.assertEqual(len(result["test_definitions"]), 6)
        self.assertEqual(
            result["license_blob"], "9cecc1d4669ee8af2ca727a5d8cde10cd8b2d7cc"
        )
