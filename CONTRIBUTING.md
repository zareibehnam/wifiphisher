# Contributing to v2

Start with [AGENTS.md](AGENTS.md) and [the backlog](TODO.md). Keep changes
small and testable on v2-development. Preserve existing notices and document
modifications under [GPLv3](LICENSE.txt). Check third-party asset licenses.

Use typed Python, four spaces, explicit resource ownership and small modules.
Keep side effects out of imports. Exercise success, invalid input, cancellation
and cleanup where relevant. Use deterministic synthetic fixtures. For TypeScript
use strict types, accessible components and tests for keyboard and RTL behavior.

Use a full clone. Run the standard-library suite from the root, without sudo.
The following quality checks use an isolated virtual environment.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m scripts.baseline | diff -u docs/baseline.json -
python -m unittest discover -s tests/unit
python -m pytest -q tests/unit
ruff check core scripts tests/unit
ruff format --check core scripts tests/unit
mypy --strict --explicit-package-bases core scripts tests/unit
git diff --check
git diff --cached --check
```

Scope discovery explicitly. Running setup.py or collecting tests at the root
can invoke legacy modules. Run the same quality checks on new source directories.
Include changed files, results and remaining risks in the session records.
