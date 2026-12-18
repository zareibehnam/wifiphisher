"""Static browser report contract."""

import unittest
from dataclasses import replace
from html.parser import HTMLParser

from core.scanner.report import as_html
from core.scanner.selection import Query, select


class Structure(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.tags: list[str] = []
        self.links: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.tags.append(tag)
        self.links.extend(
            k for k, _ in attrs if k in {"src", "href", "action"} or k.startswith("on")
        )


class ReportTests(unittest.TestCase):
    def test_self_contained_disclosures(self) -> None:
        html = as_html(select(Query()))
        parser = Structure()
        parser.feed(html)
        self.assertEqual(parser.tags.count("details"), 10)
        self.assertEqual(parser.tags.count("summary"), 10)
        self.assertNotIn("script", parser.tags)
        self.assertNotIn("form", parser.tags)
        self.assertFalse(parser.links)
        self.assertIn("default-src 'none'", html)
        self.assertIn("74%", html)
        self.assertIn("آزمایشگاه", html)
        self.assertIn("Wi-Fi 6E", html)

    def test_escaped_name_and_single_gap(self) -> None:
        result = select(Query(search="atrium", start=2, end=2))
        custom = replace(result.rows[0], ssid="<script>test</script>")
        html = as_html(replace(result, rows=(custom,)))
        self.assertIn("&lt;script&gt;", html)
        self.assertNotIn("<script>", html)
        self.assertIn("No signal sample", html)

    def test_empty_and_scoped(self) -> None:
        self.assertIn("No matches", as_html(select(Query(search="missing"))))
        html = as_html(select(Query(search="maple", start=0, end=0)))
        self.assertIn("68%", html)
        self.assertIn("2437", html)
        self.assertNotIn("Aster Lab", html)
        self.assertEqual(html.count("<details>"), 1)
