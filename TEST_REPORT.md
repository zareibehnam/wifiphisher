# Test evidence

## 2026-12-18 • P01 static baseline

Darwin arm64, Git 2.52.0, CPython 3.14.2, full clone. Run from repository root
with the tools pinned in requirements-dev.txt in an isolated virtual environment.

| Command | Observed |
| --- | --- |
| `python -m scripts.baseline \| diff -u docs/baseline.json -` | Matched, including three legacy warning locations |
| `python -m unittest discover -s tests/unit` | 3 passed |
| `python -m pytest -q tests/unit` | Same 3 passed |
| `ruff check scripts tests/unit` and `ruff format --check scripts tests/unit` | Passed on 2 files |
| `mypy --strict --explicit-package-bases scripts tests/unit` | Passed on 2 files |

The first run lacked the new baseline module as expected. Corrected import ordering
and a missing list annotation found by Ruff and mypy. Both checks passed on rerun.
The inventory checks syntax, declaration counts, license identity and duplicate
groups without executing source. It cannot certify runtime compatibility.

Legacy setup and test suites were excluded by the [audit](docs/AUDIT.md).
No Kali, hardware, GUI, remote CI, build, package, live service or release
result is implied by these checks.

## 2026-12-18 • P00 recovery documents

Repeated the commands above. Both runners passed the same five tests. The two
new checks cover document links, phase sections, acceptance headings and IDs
for the original 331 tasks. Corrected the regex flag name flagged by Ruff.
Format, lint and strict types passed on three files. Both `git diff --check`
and `git diff --cached --check` passed.
