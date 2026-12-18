"""Inventory a pinned Git tree without importing or installing legacy code."""

import ast
import json
import subprocess
import warnings
from collections import Counter
from pathlib import Path
from typing import TypedDict

ROOT = Path(__file__).resolve().parents[1]
BASE = "8416364ebcc3282d3b8d144b3419c9c03c4f0bb2"


class Inventory(TypedDict):
    revision: str
    commits: int
    tracked_files: int
    python_files: int
    test_definitions: dict[str, int]
    duplicate_data_groups: int
    license_blob: str
    syntax_warnings: list[str]


def git(*args: str) -> bytes:
    return subprocess.check_output(["git", "--no-replace-objects", *args], cwd=ROOT)


def inspect_python(path: str, source: bytes) -> int:
    """Count declarations, including shadowed names, independently of pytest."""
    tree = ast.parse(source, filename=path)
    return sum(
        isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))
        and node.name.startswith("test_")
        for node in ast.walk(tree)
    )


def inventory() -> Inventory:
    if git("rev-parse", "--is-shallow-repository").strip() == b"true":
        raise RuntimeError("The audit requires a full clone with history.")
    files: dict[str, str] = {}
    tests = {}
    for entry in git("ls-tree", "-r", "-z", BASE).decode().split("\0"):
        if entry:
            header, name = entry.split("\t", 1)
            files[name] = header.split()[2]
    python = [path for path in files if path.endswith(".py")]
    issues: list[str] = []
    for path in [*python, "bin/wifiphisher"]:
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always", SyntaxWarning)
            count = inspect_python(path, git("cat-file", "blob", files[path]))
        issues.extend(
            f"{path}:{w.lineno}" for w in caught if w.category is SyntaxWarning
        )
        if path.startswith("tests/test_"):
            tests[path] = count
    assets = Counter(
        oid for path, oid in files.items() if path.startswith("wifiphisher/data/")
    )
    return Inventory(
        revision=BASE,
        syntax_warnings=issues,
        commits=int(git("rev-list", "--count", BASE)),
        tracked_files=len(files),
        python_files=len(python),
        test_definitions=tests,
        duplicate_data_groups=sum(n > 1 for n in assets.values()),
        license_blob=files["LICENSE.txt"],
    )


if __name__ == "__main__":
    print(json.dumps(inventory(), indent=2, sort_keys=True))
