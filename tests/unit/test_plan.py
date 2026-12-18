"""Verify the recovery documents and stable roadmap identifiers."""

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


class PlanTests(unittest.TestCase):
    def test_local_links(self) -> None:
        names = "AGENTS TODO PROGRESS NEXT_STEPS ARCHITECTURE CHANGELOG TEST_REPORT CONTRIBUTING SECURITY README docs/AUDIT docs/HARDWARE docs/SCANNER tests/hardware/README"
        for name in names.split():
            path = ROOT / f"{name}.md"
            body = path.read_text(encoding="utf-8")
            self.assertTrue(body.strip())
            for link in re.findall(r"\]\(([^)]+)\)", body):
                if not link.startswith(("https://", "#")):
                    self.assertTrue((path.parent / link.split("#")[0]).exists(), link)

    def test_original_tasks_have_unique_ids_and_acceptance(self) -> None:
        plan = (ROOT / "TODO.md").read_text(encoding="utf-8")
        counts = [
            18,
            16,
            17,
            26,
            18,
            18,
            20,
            20,
            13,
            18,
            15,
            19,
            32,
            13,
            13,
            25,
            16,
            14,
        ]
        ids = re.findall(r"^- \[[ x]\] (P\d+\.\d+)", plan, re.MULTILINE)
        self.assertEqual(len(ids), len(set(ids)))
        for phase, count in enumerate(counts, 1):
            section = plan.split(f"## Phase {phase} — ", 1)[1].split("## Phase ")[0]
            self.assertIn("**Acceptance**", section.split("- [", 1)[0])
            for index in range(1, count + 1):
                task = f"P{phase:02}.{index:02}"
                self.assertIn(task, ids)
                self.assertIn(task, section)
