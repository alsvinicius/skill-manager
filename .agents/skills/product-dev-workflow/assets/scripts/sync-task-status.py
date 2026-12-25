#!/usr/bin/env python3
"""Generate docs/planning/task-status.js from docs/planning/task-status.json.

The JSON stays the single source of truth. The .js is a generated copy
(`window.TASK_STATUS = {...};`) that lets the static portal read the data when
it is opened straight from disk (file://), where browsers block fetching the JSON.

Usage: sync-task-status.py [--root PROJECT_ROOT] [--docs docs] [--check]
Run it in every step that edits task-status.json. --check only reports drift.
"""
import argparse, json, sys
from pathlib import Path

HEADER = "// Generated from task-status.json by sync-task-status.py. Do not edit.\n"


def render(data) -> str:
    return HEADER + "window.TASK_STATUS = " + json.dumps(data, ensure_ascii=False, indent=2) + ";\n"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=".")
    ap.add_argument("--docs", default="docs")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    base = Path(a.root) / a.docs / "planning"
    src, dst = base / "task-status.json", base / "task-status.js"
    try:
        data = json.loads(src.read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        print(f"cannot read {src}: {e}", file=sys.stderr)
        return 1
    want = render(data)
    have = dst.read_text(encoding="utf-8") if dst.is_file() else None
    if a.check:
        if have != want:
            print(f"{dst} is missing or stale; run sync-task-status.py")
            return 1
        return 0
    if have != want:
        dst.write_text(want, encoding="utf-8")
        print(f"wrote {dst}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
