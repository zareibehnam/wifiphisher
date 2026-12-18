"""Query scope, chart denominators and simulated time boundaries."""

import unittest

from core.hardware import Band
from core.scanner import PMF, Auth, Generation
from core.scanner.selection import Query, Sort, select


class SelectionTests(unittest.TestCase):
    def test_combined_filters(self) -> None:
        result = select(
            Query(
                search=" aStEr ",
                band=Band.GHZ5,
                channel=36,
                auth=Auth.SAE,
                pmf=PMF.REQUIRED,
                generation=Generation.WIFI6,
                min_rssi=-44,
            )
        )
        self.assertEqual(len(result.rows), 1)
        self.assertEqual(result.rows[0].ssid, "Aster Lab")
        self.assertFalse(select(Query(min_rssi=-43)).rows)
        self.assertEqual(len(select(Query(hidden=True)).rows), 1)

    def test_search_unicode_and_bssid(self) -> None:
        for term in ("BU\u0308CHER", "آزمایش", ":00:0a"):
            self.assertEqual(len(select(Query(search=term)).rows), 1)
        self.assertEqual(len(select(Query(search="aster")).rows), 2)

    def test_stable_and_unknown_last(self) -> None:
        for field in Sort:
            for descending in (False, True):
                result = select(Query(sort=field, descending=descending))
                self.assertEqual(len(result.rows), 10)
                if field in (Sort.RSSI, Sort.QUALITY):
                    self.assertIsNone(result.rows[-1].rssi)
        for descending in (False, True):
            rows = select(Query(sort=Sort.RSSI, descending=descending)).rows
            ties = [r.bssid for r in rows if r.rssi == -64]
            self.assertEqual(len(ties), 2)
            self.assertEqual(ties, sorted(ties))
            self.assertEqual(rows[0].rssi, -44 if descending else -80)

    def test_history_is_by_identifier_not_name(self) -> None:
        result = select(Query(search="aster", start=1, end=3))
        self.assertEqual(result.seconds, (5, 10, 15))
        self.assertEqual(
            [result.history(r) for r in result.rows], [(-56, -49, -46), (-65, -63, -65)]
        )
        self.assertEqual(result.rows[0].rssi, -46)
        atrium = select(Query(search="atrium", start=2, end=2))
        self.assertEqual(atrium.history(atrium.rows[0]), (None,))

    def test_invalid_queries(self) -> None:
        for start, end in ((2, 1), (-1, 4), (1, 8), (True, 2)):
            with self.assertRaises(ValueError):
                Query(start=start, end=end)
        with self.assertRaises(ValueError):
            Query(channel=0)
        with self.assertRaises(ValueError):
            Query(min_rssi=1)

    def test_chart_counts_and_load_are_independent(self) -> None:
        full = select(Query())
        self.assertEqual(sum(full.frequencies.values()), 10)
        self.assertEqual(full.frequencies[2437], 2)
        self.assertEqual(full.utilization[2437], 74)
        self.assertEqual(len(full.utilization), 8)
        self.assertEqual(select(Query(search="maple")).utilization, {2437: 74})
        same_channel = select(Query(channel=1))
        self.assertEqual(same_channel.frequencies, {2412: 1, 5955: 1})
        self.assertEqual(select(Query(search="absent")).frequencies, {})
