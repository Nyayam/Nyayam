"""YAML draft format (W02-05; ADR-0011): loading, per-object schema validation and error reporting.

File kinds, recognised by their top-level shape:

* **objects file** (``content/<life_event>/*.yaml``): a list of knowledge objects, as in
  KNOWLEDGE_MODEL §9. YAML is an *import format*, so every object must be ``status: draft``. Fields the
  system sets (``authored_by``, ``reviewed_by``, ``review_checklist``, ``created_at``, ``updated_at``) are
  rejected. ``based_on_version`` (optional) is the import guard used by ``ks import`` (W03-02).
* **passages file** (``content/sources/passages/*.yaml``): a mapping with ``source_id``,
  ``source_version`` and ``passages`` (KNOWLEDGE_MODEL §5).
* **golden journey** (``content/<life_event>/golden/*.yaml``): a mapping with ``scenario`` (W02-11,
  ``app.knowledge.golden``).

The loader is deliberately stricter than plain ``yaml.safe_load``:

* YAML 1.2 booleans only (``true``/``false``). ``yes``, ``no``, ``on`` and ``off`` stay strings, so the
  answer ``yes`` to a yes/no question is never turned into ``True``.
* Duplicate keys are errors; they would otherwise silently keep the last value.
* Anchors and aliases are rejected (no hidden sharing, no alias expansion attacks).
* Files over 1 MB are rejected.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml
from pydantic import TypeAdapter, ValidationError

from app.knowledge.golden import GoldenJourney
from app.knowledge.model import KnowledgeObject, KnowledgeObjectBase, PassageSet

MAX_FILE_BYTES = 1_000_000
SYSTEM_FIELDS = ("authored_by", "reviewed_by", "review_checklist", "created_at", "updated_at")
YAML_ONLY_FIELDS = ("based_on_version",)
_OBJECT = TypeAdapter[KnowledgeObjectBase](KnowledgeObject)


class KsLoader(yaml.SafeLoader):
    """SafeLoader with YAML 1.2 booleans, no duplicate keys and no aliases."""

    def compose_node(self, parent: Any, index: Any) -> Any:
        if self.check_event(yaml.AliasEvent):
            event = self.peek_event()  # type: ignore[no-untyped-call]
            raise yaml.composer.ComposerError(
                None, None, "anchors and aliases are not allowed", event.start_mark
            )
        return super().compose_node(parent, index)

    def construct_mapping(self, node: Any, deep: bool = False) -> Any:
        seen: set[Any] = set()
        for key_node, _ in node.value:
            key = self.construct_object(key_node, deep=deep)
            if key in seen:
                raise yaml.constructor.ConstructorError(
                    None, None, f"duplicate key {key!r}", key_node.start_mark
                )
            seen.add(key)
        return super().construct_mapping(node, deep)


KsLoader.yaml_implicit_resolvers = {
    first: [(tag, regex) for tag, regex in resolvers if tag != "tag:yaml.org,2002:bool"]
    for first, resolvers in yaml.SafeLoader.yaml_implicit_resolvers.items()
}
KsLoader.add_implicit_resolver(
    "tag:yaml.org,2002:bool", re.compile(r"^(?:true|True|TRUE|false|False|FALSE)$"), list("tTfF")
)


def parse_yaml(text: str) -> Any:
    """Parse YAML with :class:`KsLoader` (a SafeLoader: no arbitrary objects are constructed)."""
    return yaml.load(text, Loader=KsLoader)  # noqa: S506 - KsLoader is a SafeLoader subclass


@dataclass(frozen=True, order=True)
class Problem:
    """One reported error: where it is, which object, which field, which rule, and what is wrong."""

    path: str
    line: int
    object_id: str
    field: str
    rule: str
    message: str

    def render(self) -> str:
        where = f"{self.path}:{self.line}" if self.line else self.path
        who = f" {self.object_id}" if self.object_id else ""
        what = f" {self.field}:" if self.field else ""
        return f"{where}: [{self.rule}]{who}{what} {self.message}"


@dataclass
class LoadedFile:
    path: str
    objects: list[KnowledgeObjectBase] = field(default_factory=list)
    lines: dict[str, int] = field(default_factory=dict)
    passage_sets: list[PassageSet] = field(default_factory=list)
    golden: list[GoldenJourney] = field(default_factory=list)
    problems: list[Problem] = field(default_factory=list)


def _field_path(loc: tuple[int | str, ...]) -> str:
    # Drop pydantic's union tags (e.g. "Procedure", "function-after[...]") so the path reads like the YAML.
    parts = [str(p) for p in loc if not (isinstance(p, str) and (p[:1].isupper() or "[" in p or "-" in p))]
    return ".".join(parts)


def _errors(error: ValidationError) -> list[tuple[str, str]]:
    out: list[tuple[str, str]] = []
    for e in error.errors(include_url=False):
        message = str(e["msg"]).removeprefix("Value error, ")
        field_name = _field_path(tuple(e["loc"]))
        out.extend((field_name, m) for m in message.split("; "))
    return list(dict.fromkeys(out))  # union branches can repeat the same message


def _item_lines(text: str) -> list[int]:
    """1-based start line of each top-level list item (for error messages)."""
    node = yaml.compose(text, Loader=KsLoader)
    if isinstance(node, yaml.SequenceNode):
        return [item.start_mark.line + 1 for item in node.value]
    return []


def load_file(path: Path, display: str | None = None) -> LoadedFile:
    shown = display or path.as_posix()
    result = LoadedFile(shown)

    def problem(line: int, object_id: str, field_name: str, rule: str, message: str) -> None:
        result.problems.append(Problem(shown, line, object_id, field_name, rule, message))

    if path.stat().st_size > MAX_FILE_BYTES:
        problem(0, "", "", "YAML", f"file is larger than {MAX_FILE_BYTES} bytes")
        return result
    text = path.read_text(encoding="utf-8")
    try:
        data = parse_yaml(text)
        lines = _item_lines(text)
    except yaml.YAMLError as error:
        mark = getattr(error, "problem_mark", None)
        problem(mark.line + 1 if mark else 0, "", "", "YAML", str(getattr(error, "problem", error)))
        return result

    if isinstance(data, dict) and "passages" in data:
        try:
            result.passage_sets.append(PassageSet.model_validate(data))
        except ValidationError as error:
            for field_name, message in _errors(error):
                problem(1, str(data.get("source_id", "")), field_name, "SCHEMA", message)
        return result
    if isinstance(data, dict) and "scenario" in data:
        try:
            result.golden.append(GoldenJourney.model_validate(data))
        except ValidationError as error:
            who = f"{data.get('life_event', '')}/{data.get('scenario', '')}"
            for field_name, message in _errors(error):
                problem(1, who, field_name, "SCHEMA", message)
        return result
    if not isinstance(data, list):
        problem(
            1,
            "",
            "",
            "YAML",
            "an objects file must be a list of objects; a passages file must have 'passages'; "
            "a golden journey must have 'scenario'",
        )
        return result

    for index, item in enumerate(data):
        line = lines[index] if index < len(lines) else 0
        if not isinstance(item, dict):
            problem(line, "", "", "YAML", "each list item must be a mapping (one knowledge object)")
            continue
        object_id = str(item.get("id", f"item {index + 1}"))
        for name in SYSTEM_FIELDS:
            if name in item:
                problem(
                    line, object_id, name, "Y2", "is set by the system; remove it from the YAML (ADR-0011)"
                )
        if item.get("status") != "draft":
            problem(
                line,
                object_id,
                "status",
                "Y1",
                "YAML files contain drafts only: use 'status: draft' (ADR-0011)",
            )
        based_on = item.get("based_on_version")
        if based_on is not None and (
            isinstance(based_on, bool) or not isinstance(based_on, int) or based_on < 1
        ):
            problem(line, object_id, "based_on_version", "Y3", "must be a whole number >= 1")
        clean = {k: v for k, v in item.items() if k not in SYSTEM_FIELDS and k not in YAML_ONLY_FIELDS}
        try:
            obj = _OBJECT.validate_python(clean)
        except ValidationError as error:
            for field_name, message in _errors(error):
                problem(line, object_id, field_name, "SCHEMA", message)
            continue
        result.objects.append(obj)
        result.lines.setdefault(obj.id, line)
    return result


def yaml_files(paths: list[Path]) -> list[Path]:
    """Every ``*.yaml``/``*.yml`` file under the given files or directories, in a stable order."""
    found: set[Path] = set()
    for path in paths:
        if path.is_dir():
            found.update(p for p in path.rglob("*") if p.suffix in (".yaml", ".yml") and p.is_file())
        elif path.is_file():
            found.add(path)
    return sorted(found)
