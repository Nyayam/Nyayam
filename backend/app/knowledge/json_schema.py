"""JSON Schema for editor autocompletion of the YAML drafts (W02-05; ADR-0011).

Generated from the Pydantic models, then narrowed to the YAML format: ``status`` must be ``draft``, the fields
the system sets are removed, and ``based_on_version`` is allowed. Pydantic stays the authority: an editor
may accept something that ``ks validate`` still rejects (for example a G1-G9 rule), never the reverse
for the fields it describes.
"""

from __future__ import annotations

import json
from typing import Any

from pydantic import TypeAdapter

from app.knowledge.golden import GoldenJourney
from app.knowledge.model import OBJECT_CLASSES, KnowledgeObject, PassageSet
from app.knowledge.yaml_io import SYSTEM_FIELDS

SCHEMA_DIALECT = "https://json-schema.org/draft/2020-12/schema"
FILES = {
    "knowledge-objects.schema.json": "objects",
    "passages.schema.json": "passages",
    "golden-journey.schema.json": "golden",
}


def objects_file_schema() -> dict[str, Any]:
    schema = TypeAdapter(list[KnowledgeObject]).json_schema(ref_template="#/$defs/{model}")
    defs: dict[str, Any] = schema.get("$defs", {})
    for name in (cls.__name__ for cls in OBJECT_CLASSES.values()):
        props: dict[str, Any] = defs[name]["properties"]
        for system_field in SYSTEM_FIELDS:
            props.pop(system_field, None)
        props["status"] = {"const": "draft", "description": "YAML files contain drafts only (ADR-0011)."}
        props["based_on_version"] = {
            "type": "integer",
            "minimum": 1,
            "description": "Import guard: the database version this draft was edited from (ks import).",
        }
        defs[name]["required"] = [r for r in defs[name].get("required", []) if r not in SYSTEM_FIELDS]
    return {
        "$schema": SCHEMA_DIALECT,
        "title": "KanoonSetu knowledge objects (YAML drafts)",
        "description": "A list of knowledge objects; see docs/KNOWLEDGE_MODEL.md and content/FORMAT.md.",
        **schema,
    }


def passages_file_schema() -> dict[str, Any]:
    schema = PassageSet.model_json_schema(ref_template="#/$defs/{model}")
    return {
        "$schema": SCHEMA_DIALECT,
        "title": "KanoonSetu passages of one source version",
        **{k: v for k, v in schema.items() if k != "title"},
    }


def golden_file_schema() -> dict[str, Any]:
    schema = GoldenJourney.model_json_schema(ref_template="#/$defs/{model}")
    return {
        "$schema": SCHEMA_DIALECT,
        "title": "KanoonSetu golden journey (one scenario)",
        **{k: v for k, v in schema.items() if k != "title"},
    }


def render(kind: str) -> str:
    builders = {
        "objects": objects_file_schema,
        "passages": passages_file_schema,
        "golden": golden_file_schema,
    }
    schema = builders[kind]()
    return json.dumps(schema, indent=2, ensure_ascii=False) + "\n"
