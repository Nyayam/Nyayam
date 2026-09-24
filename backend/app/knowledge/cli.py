"""``ks``: knowledge tools for editors and CI (W02-05).

    ks validate [PATH ...] [--schema-only] [--release]
        Validate YAML drafts: per-object schema (T-KG-01), then graph rules G1-G9 (T-KG-03) over all
        the files together, then golden journeys against that set (rule GJ). Every error names the
        file, line, object, field and rule. Exit code 1 on any error.
    ks schema [--out DIR] [--check]
        Write (or, with --check, compare) the JSON Schemas used for editor autocompletion.

It reads local files only; it never contacts a network service.
"""

from __future__ import annotations

import argparse
import sys
from collections.abc import Sequence
from pathlib import Path

from app.knowledge.golden import check_golden
from app.knowledge.integrity import Snapshot, check
from app.knowledge.json_schema import FILES, render
from app.knowledge.yaml_io import Problem, load_file, yaml_files

DEFAULT_CONTENT = Path("content")
DEFAULT_SCHEMA_DIR = Path("content") / "schema"


def validate(paths: Sequence[Path], *, schema_only: bool = False, release: bool = False) -> list[Problem]:
    files = yaml_files(list(paths))
    problems: list[Problem] = []
    loaded = [load_file(f) for f in files]
    for lf in loaded:
        problems.extend(lf.problems)
    if schema_only:
        return sorted(problems)
    where: dict[str, tuple[str, int]] = {}
    for lf in loaded:
        for object_id, line in lf.lines.items():
            where.setdefault(object_id, (lf.path, line))
    snapshot, duplicates = Snapshot.build(
        [o for lf in loaded for o in lf.objects], [p for lf in loaded for p in lf.passage_sets]
    )
    for v in [*duplicates, *check(snapshot, release=release)]:
        path, line = where.get(v.object_id, ("(set)", 0))
        problems.append(Problem(path, line, v.object_id, "", v.rule, v.message))
    for lf in loaded:
        for golden in lf.golden:
            for v in check_golden(golden, snapshot):
                problems.append(Problem(lf.path, 1, v.object_id, "", v.rule, v.message))
    return sorted(problems)


def _cmd_validate(args: argparse.Namespace) -> int:
    paths = [Path(p) for p in args.paths] or [DEFAULT_CONTENT]
    missing = [p for p in paths if not p.exists()]
    if missing:
        print(f"ks validate: not found: {', '.join(map(str, missing))}", file=sys.stderr)
        return 2
    files = yaml_files(paths)
    problems = validate(paths, schema_only=args.schema_only, release=args.release)
    for p in problems:
        print(p.render())
    mode = "schema only" if args.schema_only else ("release" if args.release else "draft")
    status = "FAILED" if problems else "OK"
    print(f"ks validate ({mode}): {len(files)} file(s), {len(problems)} problem(s): {status}")
    return 1 if problems else 0


def _cmd_schema(args: argparse.Namespace) -> int:
    out_dir = Path(args.out)
    stale: list[str] = []
    for name, kind in FILES.items():
        target = out_dir / name
        text = render(kind)
        if args.check:
            if not target.exists() or target.read_text(encoding="utf-8") != text:
                stale.append(str(target))
        else:
            out_dir.mkdir(parents=True, exist_ok=True)
            target.write_text(text, encoding="utf-8", newline="\n")
            print(f"wrote {target}")
    if stale:
        print(
            f"ks schema: out of date (run 'ks schema --out {out_dir}'): {', '.join(stale)}", file=sys.stderr
        )
        return 1
    return 0


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="ks", description="KanoonSetu knowledge tools")
    sub = parser.add_subparsers(dest="command", required=True)

    v = sub.add_parser("validate", help="validate YAML drafts (schema + G1-G9)")
    v.add_argument("paths", nargs="*", help="files or directories (default: ./content)")
    v.add_argument("--schema-only", action="store_true", help="per-object checks only; skip G1-G9")
    v.add_argument(
        "--release", action="store_true", help="release rules: published objects, no verify: items"
    )
    v.set_defaults(func=_cmd_validate)

    s = sub.add_parser("schema", help="write the JSON Schemas for editors")
    s.add_argument(
        "--out", default=str(DEFAULT_SCHEMA_DIR), help="output directory (default: content/schema)"
    )
    s.add_argument("--check", action="store_true", help="fail if the files differ from the models")
    s.set_defaults(func=_cmd_schema)

    args = parser.parse_args(argv)
    code: int = args.func(args)
    return code


if __name__ == "__main__":
    sys.exit(main())
