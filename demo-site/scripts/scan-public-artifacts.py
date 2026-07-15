#!/usr/bin/env python3
"""Fail when a public build contains private runtime or identity markers."""

from __future__ import annotations

import re
import sys
from pathlib import Path


PATTERNS = [
    ("private directory", re.compile(r"(?:^|[/'\"\\])\.tasteprint(?:[/\"'\\]|$)", re.I)),
    ("private runtime", re.compile(r"\.openclaw|tump-lab", re.I)),
    ("absolute user path", re.compile(r"/Users/[^/\s]+/")),
    ("email address", re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.I)),
    ("bearer token", re.compile(r"\bBearer\s+[A-Za-z0-9._~+/=-]{16,}", re.I)),
    ("AWS access key", re.compile(r"\bAKIA[0-9A-Z]{16}\b")),
]
TEXT_SUFFIXES = {".html", ".js", ".css", ".json", ".svg", ".txt", ".map", ".xml"}


def main() -> int:
    root = Path(sys.argv[1] if len(sys.argv) > 1 else "dist")
    if not root.is_dir():
        print(f"Scan target is missing: {root}", file=sys.stderr)
        return 1

    failures: list[str] = []
    for path in sorted(root.rglob("*")):
        if not path.is_file():
            continue
        relative = path.relative_to(root).as_posix()
        if path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        for label, pattern in PATTERNS:
            if pattern.search(text) or pattern.search(relative):
                failures.append(f"{relative}: {label}")

    if failures:
        print("Public artifact scan failed:", file=sys.stderr)
        for failure in failures:
            print(f"  {failure}", file=sys.stderr)
        return 1

    print(f"Public artifact scan passed ({sum(1 for item in root.rglob('*') if item.is_file())} files).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
