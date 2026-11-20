"""Typed knowledge model (W02-03): the nine object types, relations and Condition expressions.

This module is the single implementation of docs/KNOWLEDGE_MODEL.md §2 to §5 and §7.1 (schema validation).
The API, the YAML tools (``ks validate``) and CI all use it. Cross-object rules (G1 to G9) live in
``app.knowledge.integrity``; this module checks one object at a time.

Two fields come from the approved plan rather than KNOWLEDGE_MODEL §2.1:

* ``verify``: open legal facts (MEP §9.1). An object that carries one cannot be published.
* ``applies_if`` on a ``NEXT_STEP`` edge: KNOWLEDGE_MODEL §3 allows ``APPLIES_IF`` from a NEXT_STEP *edge*
  to a Condition. An edge is not an object, so its condition is stored as an edge property.

Adding an object type or a relationship type needs an ADR (KNOWLEDGE_MODEL §1.6).
"""

from __future__ import annotations

import hashlib
import re
from datetime import date, datetime
from enum import StrEnum
from typing import Annotated, Any, ClassVar, Literal
from urllib.parse import urlsplit

from pydantic import (
    BaseModel,
    ConfigDict,
    Discriminator,
    Field,
    StringConstraints,
    Tag,
    field_validator,
    model_validator,
)

# ------------------------------------------------------------------------ enums


class ObjectType(StrEnum):
    LIFE_EVENT = "LifeEvent"
    RIGHT = "Right"
    DUTY = "Duty"
    PROCEDURE = "Procedure"
    DOCUMENT = "Document"
    AUTHORITY = "Authority"
    TIMELINE = "Timeline"
    CONDITION = "Condition"
    SOURCE = "Source"


class PubStatus(StrEnum):
    DRAFT = "draft"
    IN_REVIEW = "in_review"
    PUBLISHED = "published"
    SUPERSEDED = "superseded"
    WITHDRAWN = "withdrawn"


class RelType(StrEnum):
    HAS_RIGHT = "HAS_RIGHT"
    HAS_DUTY = "HAS_DUTY"
    HAS_PROCEDURE = "HAS_PROCEDURE"
    NEXT_STEP = "NEXT_STEP"
    APPLIES_IF = "APPLIES_IF"
    REQUIRES = "REQUIRES"
    HANDLED_BY = "HANDLED_BY"
    HAS_TIMELINE = "HAS_TIMELINE"
    EXCEPTION = "EXCEPTION"
    CITES = "CITES"
    SUPERSEDES = "SUPERSEDES"


REVIEWED_STATUSES = frozenset({PubStatus.PUBLISHED, PubStatus.SUPERSEDED})

# ------------------------------------------------------------------------ identifiers (§4)

ID_PREFIX: dict[ObjectType, str] = {
    ObjectType.LIFE_EVENT: "LE",
    ObjectType.RIGHT: "RT",
    ObjectType.DUTY: "DU",
    ObjectType.PROCEDURE: "PR",
    ObjectType.DOCUMENT: "DOC",
    ObjectType.AUTHORITY: "AU",
    ObjectType.TIMELINE: "TL",
    ObjectType.CONDITION: "CD",
    ObjectType.SOURCE: "SRC",
}
PREFIX_TYPE: dict[str, ObjectType] = {prefix: t for t, prefix in ID_PREFIX.items()}

# Same patterns as the database CHECK constraints (DATABASE_SCHEMA §3).
OBJECT_ID_RE = re.compile(r"^(LE|RT|DU|PR|DOC|AU|TL|CD)-[A-Z]{2,4}-\d{4}$")
SOURCE_ID_RE = re.compile(r"^SRC-[A-Z0-9-]{3,40}$")
PASSAGE_ID_RE = re.compile(r"^[A-Z][A-Z0-9]*-S[0-9]+[A-Z]?(-[0-9A-Za-z]+)*(-P[0-9]+)?$")
FACT_KEY_RE = r"^[a-z][a-z0-9_]{0,39}$"


def type_of_id(object_id: str) -> ObjectType | None:
    """Object type implied by an id's prefix, or None if the id is malformed."""
    if SOURCE_ID_RE.match(object_id):
        return ObjectType.SOURCE
    if OBJECT_ID_RE.match(object_id):
        return PREFIX_TYPE[object_id.split("-", 1)[0]]
    return None


def _id_of(object_type: ObjectType) -> str:
    return rf"^{ID_PREFIX[object_type]}-[A-Z]{{2,4}}-\d{{4}}$"


LifeEventId = Annotated[str, StringConstraints(pattern=_id_of(ObjectType.LIFE_EVENT))]
ProcedureId = Annotated[str, StringConstraints(pattern=_id_of(ObjectType.PROCEDURE))]
ConditionId = Annotated[str, StringConstraints(pattern=_id_of(ObjectType.CONDITION))]
SourceId = Annotated[str, StringConstraints(pattern=SOURCE_ID_RE.pattern)]
PassageId = Annotated[str, StringConstraints(pattern=PASSAGE_ID_RE.pattern)]
AnyId = Annotated[str, StringConstraints(pattern=rf"{OBJECT_ID_RE.pattern}|{SOURCE_ID_RE.pattern}")]
FactKey = Annotated[str, StringConstraints(pattern=FACT_KEY_RE)]
Sha256 = Annotated[str, StringConstraints(pattern=r"^[0-9a-f]{64}$")]
Jurisdiction = Annotated[str, StringConstraints(pattern=r"^IN(-[A-Z]{2})?$")]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


Str80 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Str120 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Str160 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
Str200 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Str300 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)]
Str400 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=400)]
Str600 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=600)]
Str1000 = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]


# ------------------------------------------------------------------------ official domains

# SECURITY_SPECIFICATION §11: official domains. State government domains are added by ADR.
OFFICIAL_DOMAINS = frozenset(
    {
        "indiacode.nic.in",
        "egazette.gov.in",
        "legislative.gov.in",
        "consumerhelpline.gov.in",
        "consumeraffairs.gov.in",
        "edaakhil.nic.in",
        "cybercrime.gov.in",
        "nalsa.gov.in",
        "doj.gov.in",
        "india.gov.in",
    }
)
_URL_RE = re.compile(r"(?i)\b(?:https?://|www\.)[^\s<>\"')]+")
# Bare domains such as "example.com/refunds"; not e-mail addresses (no "@" before the name).
_BARE_DOMAIN_RE = re.compile(
    r"(?i)(?<![@\w.-])(?:[a-z0-9-]+\.)+(?:in|com|org|net|io|gov|info|co|app|xyz|me)\b(?:/[^\s<>\"')]*)?"
)


def is_official_url(url: str) -> bool:
    host = (urlsplit(url if "://" in url else f"https://{url}").hostname or "").lower()
    return any(host == d or host.endswith(f".{d}") for d in OFFICIAL_DOMAINS)


def foreign_urls(text: str) -> list[str]:
    """URLs or bare domains in ``text`` that are not on the official allow-list (KNOWLEDGE_MODEL §7.1)."""
    urls = {m.rstrip(".,;:") for m in _URL_RE.findall(text)}
    bare = {m.group(0).rstrip(".,;:") for m in _BARE_DOMAIN_RE.finditer(text)}
    candidates = urls | {b for b in bare if not any(b in u for u in urls)}
    return sorted(u for u in candidates if not is_official_url(u))


# ------------------------------------------------------------------------ base


class Strict(BaseModel):
    """Unknown fields are errors: a misspelt field must never be silently dropped."""

    model_config = ConfigDict(extra="forbid", frozen=True, str_strip_whitespace=True)


# ------------------------------------------------------------------------ conditions (§2.4)

Scalar = str | int | float | bool
Number = int | float
MAX_CONDITION_DEPTH = 6
MAX_CONDITION_NODES = 40


class Predicate(Strict):
    """``{"fact": ..., "op": ..., "value": ...}``. ``is_unknown`` takes no value."""

    fact: FactKey
    op: Literal["eq", "neq", "in", "lt", "lte", "gt", "gte", "is_unknown"]
    value: Scalar | list[Scalar] | None = None

    @model_validator(mode="after")
    def _value_fits_operator(self) -> Predicate:
        if self.op == "is_unknown":
            if self.value is not None:
                raise ValueError("'is_unknown' takes no value")
        elif self.op == "in":
            if not isinstance(self.value, list) or not self.value:
                raise ValueError("'in' needs a non-empty list value")
        elif self.op in ("lt", "lte", "gt", "gte"):
            if isinstance(self.value, bool) or not isinstance(self.value, int | float):
                raise ValueError(f"'{self.op}' needs a number")
        elif self.value is None or isinstance(self.value, list):
            raise ValueError(f"'{self.op}' needs a single value")
        return self


class AllOf(Strict):
    all: Annotated[list[ConditionExpression], Field(min_length=1)]


class AnyOf(Strict):
    any: Annotated[list[ConditionExpression], Field(min_length=1)]


class NotOf(Strict):
    not_: ConditionExpression = Field(alias="not")

    model_config = ConfigDict(extra="forbid", frozen=True, populate_by_name=True)


def _expression_kind(value: Any) -> str | None:
    # Tags are capitalised so that error paths show only the YAML keys (see yaml_io._field_path).
    if isinstance(value, dict):
        for key, tag in (("all", "All"), ("any", "Any"), ("not", "Not"), ("fact", "Predicate")):
            if key in value:
                return tag
        return None
    for cls, tag in ((AllOf, "All"), (AnyOf, "Any"), (NotOf, "Not"), (Predicate, "Predicate")):
        if isinstance(value, cls):
            return tag
    return None


ConditionExpression = Annotated[
    Annotated[AllOf, Tag("All")]
    | Annotated[AnyOf, Tag("Any")]
    | Annotated[NotOf, Tag("Not")]
    | Annotated[Predicate, Tag("Predicate")],
    Discriminator(
        _expression_kind,
        custom_error_type="condition_expression",
        custom_error_message="expected one of: {all: [...]}, {any: [...]}, {not: {...}}, {fact, op, value}",
    ),
]
AllOf.model_rebuild()
AnyOf.model_rebuild()
NotOf.model_rebuild()


def children(expression: ConditionExpression) -> list[ConditionExpression]:
    if isinstance(expression, AllOf):
        return list(expression.all)
    if isinstance(expression, AnyOf):
        return list(expression.any)
    if isinstance(expression, NotOf):
        return [expression.not_]
    return []


def predicates(expression: ConditionExpression) -> list[Predicate]:
    """Every predicate in the expression, depth first."""
    if isinstance(expression, Predicate):
        return [expression]
    return [p for child in children(expression) for p in predicates(child)]


def _shape(expression: ConditionExpression) -> tuple[int, int]:
    """(depth, node count)."""
    sub = [_shape(c) for c in children(expression)]
    return 1 + max((d for d, _ in sub), default=0), 1 + sum(n for _, n in sub)


# ------------------------------------------------------------------------ clarifying questions (§2.3)

QuestionKind = Literal["single_choice", "yes_no", "amount_band", "date_band"]
YES_NO_VALUES = ("yes", "no")
# The "Not sure" answer the API adds to every question (API_SPECIFICATION §3). The condition evaluator reads
# it as no answer, so an authored option can never use it.
UNKNOWN_ANSWER = "unknown"


class QuestionOption(Strict):
    value: Annotated[str, StringConstraints(pattern=r"^[a-z0-9][a-z0-9_]{0,39}$")] | int
    label: Str80


class ClarifyingQuestion(Strict):
    key: FactKey
    text: Str160
    kind: QuestionKind
    options: list[QuestionOption] = Field(default_factory=list)
    required: bool
    why_we_ask: Str300

    @model_validator(mode="after")
    def _options_fit_kind(self) -> ClarifyingQuestion:
        values = [o.value for o in self.options]
        if len(set(values)) != len(values):
            raise ValueError("option values must be unique")
        if UNKNOWN_ANSWER in values:
            raise ValueError(
                f"option value {UNKNOWN_ANSWER!r} is reserved for the 'Not sure' answer the API adds; "
                "use the is_unknown operator for it"
            )
        if self.kind == "yes_no":
            if self.options and sorted(map(str, values)) != sorted(YES_NO_VALUES):
                raise ValueError("a yes_no question has exactly the options 'yes' and 'no'")
        elif len(self.options) < 2:
            raise ValueError(f"a {self.kind} question needs at least two options")
        return self

    def answer_values(self) -> tuple[str | int, ...]:
        """Closed answer set (free text is not allowed, §2.3)."""
        return YES_NO_VALUES if self.kind == "yes_no" else tuple(o.value for o in self.options)


# ------------------------------------------------------------------------ relations (§3)

# Allowed (from_type, relationship, to_type) triples: KNOWLEDGE_MODEL §3 / §3.1. The database table
# knowledge.relation_rule is seeded with exactly this set (migration 0001; tested for equality).
_NON_SOURCE = tuple(t for t in ObjectType if t is not ObjectType.SOURCE)
ALLOWED_TRIPLES: frozenset[tuple[ObjectType, RelType, ObjectType]] = frozenset(
    {
        (ObjectType.LIFE_EVENT, RelType.HAS_RIGHT, ObjectType.RIGHT),
        (ObjectType.LIFE_EVENT, RelType.HAS_DUTY, ObjectType.DUTY),
        (ObjectType.LIFE_EVENT, RelType.HAS_PROCEDURE, ObjectType.PROCEDURE),
        (ObjectType.PROCEDURE, RelType.NEXT_STEP, ObjectType.PROCEDURE),
        *(
            (t, RelType.APPLIES_IF, ObjectType.CONDITION)
            for t in (ObjectType.PROCEDURE, ObjectType.RIGHT, ObjectType.DUTY, ObjectType.DOCUMENT)
        ),
        (ObjectType.PROCEDURE, RelType.REQUIRES, ObjectType.DOCUMENT),
        (ObjectType.PROCEDURE, RelType.HANDLED_BY, ObjectType.AUTHORITY),
        (ObjectType.PROCEDURE, RelType.HAS_TIMELINE, ObjectType.TIMELINE),
        (ObjectType.RIGHT, RelType.HAS_TIMELINE, ObjectType.TIMELINE),
        (ObjectType.RIGHT, RelType.EXCEPTION, ObjectType.CONDITION),
        (ObjectType.PROCEDURE, RelType.EXCEPTION, ObjectType.CONDITION),
        *((t, RelType.CITES, ObjectType.SOURCE) for t in _NON_SOURCE),
        (ObjectType.SOURCE, RelType.SUPERSEDES, ObjectType.SOURCE),
    }
)

# Edge properties allowed per relationship (§3 "Edge properties").
EDGE_PROPERTIES: dict[RelType, frozenset[str]] = {
    RelType.HAS_RIGHT: frozenset({"order"}),
    RelType.HAS_DUTY: frozenset({"order"}),
    RelType.HAS_PROCEDURE: frozenset(),
    RelType.NEXT_STEP: frozenset({"order", "label", "applies_if"}),
    RelType.APPLIES_IF: frozenset(),
    RelType.REQUIRES: frozenset({"mandatory"}),
    RelType.HANDLED_BY: frozenset({"role"}),
    RelType.HAS_TIMELINE: frozenset(),
    RelType.EXCEPTION: frozenset({"note"}),
    RelType.CITES: frozenset({"passage_id", "locator", "quote_sha256"}),
    RelType.SUPERSEDES: frozenset({"effective_date"}),
}


class Relation(Strict):
    """An outgoing edge owned by the object it is listed on (§3: edges are versioned with their owner)."""

    type: RelType
    to: AnyId
    order: Annotated[int, Field(ge=0)] | None = None
    label: Str120 | None = None
    applies_if: ConditionId | None = None
    mandatory: bool | None = None
    role: Literal["receives", "decides", "helps"] | None = None
    note: Str300 | None = None
    passage_id: PassageId | None = None
    locator: Str80 | None = None
    quote_sha256: Sha256 | None = None
    effective_date: date | None = None

    @model_validator(mode="after")
    def _properties_fit_type(self) -> Relation:
        used = {name for name in _ALL_PROPERTIES if getattr(self, name) is not None}
        extra = used - EDGE_PROPERTIES[self.type]
        if extra:
            raise ValueError(f"{self.type} edges do not take: {', '.join(sorted(extra))}")
        if self.type is RelType.CITES and self.passage_id is None and self.locator is None:
            raise ValueError("CITES needs passage_id (preferred) or locator")
        if self.type is RelType.HANDLED_BY and self.role is None:
            raise ValueError("HANDLED_BY needs a role (receives, decides or helps)")
        return self

    def properties(self) -> dict[str, Any]:
        """Edge properties as stored in knowledge.relation.properties (JSON-compatible)."""
        return {
            name: (value.isoformat() if isinstance(value, date) else value)
            for name in sorted(EDGE_PROPERTIES[self.type])
            if (value := getattr(self, name)) is not None
        }


_ALL_PROPERTIES = frozenset().union(*EDGE_PROPERTIES.values())

# ------------------------------------------------------------------------ payloads (§2.2)


class LifeEventPayload(Strict):
    slug: Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]{2,40}$")]
    display_name: Str80
    description: Str600
    clarifying_questions: Annotated[list[ClarifyingQuestion], Field(max_length=5)]
    entry_step: ProcedureId
    out_of_scope_notes: Str1000
    synonyms: list[Str80] = Field(default_factory=list)
    related_life_events: list[LifeEventId] = Field(default_factory=list)

    @field_validator("clarifying_questions")
    @classmethod
    def _unique_keys(cls, questions: list[ClarifyingQuestion]) -> list[ClarifyingQuestion]:
        keys = [q.key for q in questions]
        duplicates = sorted({k for k in keys if keys.count(k) > 1})
        if duplicates:
            raise ValueError(f"duplicate question keys: {', '.join(duplicates)}")
        return questions


class RightPayload(Strict):
    statement: Str600
    limits: Str600 | None = None
    holder: Str80 | None = None


class DutyPayload(Strict):
    statement: Str600
    consequence_if_missed: Str600 | None = None


class ProcedurePayload(Strict):
    action: Str200
    step_kind: Literal["prepare", "contact", "file", "wait", "decide", "escalate", "outcome"]
    optional: bool
    expected_outcome: Str400 | None = None
    tips: list[Str300] = Field(default_factory=list)
    channel: Literal["online", "offline", "either"] | None = None
    why_it_matters: Str200 | None = None  # DEC-022


class DocumentPayload(Strict):
    name: Str120
    purpose: Str400
    mandatory: bool | None = None
    format_notes: Str400 | None = None


class ContactChannel(Strict):
    kind: Annotated[str, StringConstraints(pattern=r"^[a-z][a-z_]{1,20}$")]
    value: Str200
    verified_on: date


class AuthorityPayload(Strict):
    name: Str160
    authority_kind: Literal["court", "commission", "police", "helpline", "portal", "department", "legal_aid"]
    contact_channels: list[ContactChannel]
    jurisdiction_rule: Str600 | None = None
    hours: Str200 | None = None


class Duration(Strict):
    value: Annotated[int, Field(gt=0)] | Annotated[float, Field(gt=0)]
    unit: Literal["hours", "days", "weeks", "months", "years"]


class TimelinePayload(Strict):
    statement: Str400
    duration: Duration
    anchor: Str200
    extendable: bool | None = None
    extension_rule: Str400 | None = None


class ConditionPayload(Strict):
    expression: ConditionExpression
    description: Str400

    @field_validator("expression")
    @classmethod
    def _bounded(cls, expression: ConditionExpression) -> ConditionExpression:
        depth, nodes = _shape(expression)
        if depth > MAX_CONDITION_DEPTH or nodes > MAX_CONDITION_NODES:
            raise ValueError(
                f"expression too large (depth {depth}, {nodes} nodes; limits "
                f"{MAX_CONDITION_DEPTH} and {MAX_CONDITION_NODES})"
            )
        return expression


class SourcePayload(Strict):
    source_kind: Literal["act", "rules", "notification", "official_portal", "official_guidance"]
    issuing_body: Str200
    url: Annotated[str, StringConstraints(pattern=r"^https?://[^\s]+$", max_length=500)]
    retrieved_on: date
    file_sha256: Sha256
    authority_rank: Annotated[int, Field(ge=1, le=3)]
    act_number: Str80 | None = None
    effective_date: date | None = None
    version_label: Str120 | None = None
    amended_by: list[SourceId] = Field(default_factory=list)
    notes: Str1000 | None = None


# ------------------------------------------------------------------------ review checklist (§7.3)


class ReviewChecklist(Strict):
    """The reviewer's §7.3 checklist. Items 7 and 8 apply only to some objects (None = not applicable)."""

    passage_opened: bool
    numbers_in_passage: bool
    no_overstatement: bool
    jurisdiction_correct: bool
    neutral_language: bool
    next_review_due_set: bool
    contacts_verified: bool | None = None
    why_it_matters_supported: bool | None = None


# ------------------------------------------------------------------------ objects (§2.1)


class KnowledgeObjectBase(Strict):
    """Common header (§2.1). ``authored_by``, ``reviewed_by``, timestamps are set by the system."""

    object_type: ClassVar[ObjectType]
    summary_required: ClassVar[bool] = True
    life_events_required: ClassVar[bool] = True

    id: AnyId
    version: Annotated[int, Field(ge=1)]
    status: PubStatus
    title: Str120
    plain_summary: Str600 | None = None
    life_events: list[LifeEventId] = Field(default_factory=list)
    jurisdiction: Jurisdiction
    language: Annotated[str, StringConstraints(pattern=r"^[a-z]{2}$")]
    authored_by: Str80 | None = None
    reviewed_by: Str80 | None = None
    review_checklist: ReviewChecklist | None = None
    valid_from: date | None = None
    valid_to: date | None = None
    next_review_due: date
    change_note: Str600 | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    verify: list[Str400] = Field(default_factory=list)
    relations: list[Relation] = Field(default_factory=list)

    @model_validator(mode="after")
    def _header_rules(self) -> KnowledgeObjectBase:
        problems = self.header_problems()
        if problems:
            raise ValueError("; ".join(problems))
        return self

    def header_problems(self) -> list[str]:
        problems: list[str] = []
        if type_of_id(self.id) is not self.object_type:
            prefix = ID_PREFIX[self.object_type]
            problems.append(f"id {self.id!r} does not have the {prefix}- prefix of a {self.object_type}")
        if len(self.title) < 3:
            problems.append("title must be at least 3 characters")
        if self.summary_required and self.plain_summary is None:
            problems.append(f"plain_summary is required for a {self.object_type}")
        if self.plain_summary and (bad := foreign_urls(self.plain_summary)):
            problems.append(f"plain_summary contains a URL outside the official allow-list: {', '.join(bad)}")
        if self.life_events_required and not self.life_events:
            problems.append(f"life_events is required for a {self.object_type}")
        if len(set(self.life_events)) != len(self.life_events):
            problems.append("life_events contains duplicates")
        if self.version > 1 and self.change_note is None:
            problems.append("change_note is required when version > 1")
        if self.valid_from and self.valid_to and self.valid_to < self.valid_from:
            problems.append("valid_to is before valid_from")
        if self.reviewed_by is not None and self.reviewed_by == self.authored_by:
            problems.append("two-person rule: reviewed_by must differ from authored_by")
        if self.status in REVIEWED_STATUSES:
            if self.reviewed_by is None or self.review_checklist is None:
                problems.append(f"a {self.status} object needs reviewed_by and review_checklist")
            elif not self._checklist_complete(self.review_checklist):
                problems.append("review_checklist has an unconfirmed item")
            if self.verify:
                problems.append("an object with open verify: items cannot be published")
        applies_if = [r for r in self.relations if r.type is RelType.APPLIES_IF]
        if len(applies_if) > 1:
            problems.append("at most one APPLIES_IF relation per object")
        for relation in self.relations:
            target = type_of_id(relation.to)
            if target is None or (self.object_type, relation.type, target) not in ALLOWED_TRIPLES:
                problems.append(
                    f"relation not allowed: {self.object_type} -{relation.type}-> {target or relation.to}"
                )
        return problems

    def _checklist_complete(self, checklist: ReviewChecklist) -> bool:
        required = [
            checklist.passage_opened,
            checklist.numbers_in_passage,
            checklist.no_overstatement,
            checklist.jurisdiction_correct,
            checklist.neutral_language,
            checklist.next_review_due_set,
        ]
        if self.object_type is ObjectType.AUTHORITY:
            required.append(checklist.contacts_verified is True)
        if isinstance(self, Procedure) and self.payload.why_it_matters:
            required.append(checklist.why_it_matters_supported is True)
        return all(required)

    def cites(self) -> list[Relation]:
        return [r for r in self.relations if r.type is RelType.CITES]

    def relations_of(self, rel_type: RelType) -> list[Relation]:
        return [r for r in self.relations if r.type is rel_type]


class LifeEvent(KnowledgeObjectBase):
    object_type: ClassVar[ObjectType] = ObjectType.LIFE_EVENT
    type: Literal["LifeEvent"]
    payload: LifeEventPayload


class Right(KnowledgeObjectBase):
    object_type: ClassVar[ObjectType] = ObjectType.RIGHT
    type: Literal["Right"]
    payload: RightPayload


class Duty(KnowledgeObjectBase):
    object_type: ClassVar[ObjectType] = ObjectType.DUTY
    type: Literal["Duty"]
    payload: DutyPayload


class Procedure(KnowledgeObjectBase):
    object_type: ClassVar[ObjectType] = ObjectType.PROCEDURE
    type: Literal["Procedure"]
    payload: ProcedurePayload


class Document(KnowledgeObjectBase):
    object_type: ClassVar[ObjectType] = ObjectType.DOCUMENT
    type: Literal["Document"]
    payload: DocumentPayload


class Authority(KnowledgeObjectBase):
    object_type: ClassVar[ObjectType] = ObjectType.AUTHORITY
    life_events_required: ClassVar[bool] = False
    type: Literal["Authority"]
    payload: AuthorityPayload


class Timeline(KnowledgeObjectBase):
    object_type: ClassVar[ObjectType] = ObjectType.TIMELINE
    type: Literal["Timeline"]
    payload: TimelinePayload


class Condition(KnowledgeObjectBase):
    object_type: ClassVar[ObjectType] = ObjectType.CONDITION
    summary_required: ClassVar[bool] = False
    type: Literal["Condition"]
    payload: ConditionPayload


class Source(KnowledgeObjectBase):
    object_type: ClassVar[ObjectType] = ObjectType.SOURCE
    summary_required: ClassVar[bool] = False
    life_events_required: ClassVar[bool] = False
    type: Literal["Source"]
    payload: SourcePayload


KnowledgeObject = Annotated[
    LifeEvent | Right | Duty | Procedure | Document | Authority | Timeline | Condition | Source,
    Field(discriminator="type"),
]
OBJECT_CLASSES: dict[ObjectType, type[KnowledgeObjectBase]] = {
    cls.object_type: cls
    for cls in (LifeEvent, Right, Duty, Procedure, Document, Authority, Timeline, Condition, Source)
}

# ------------------------------------------------------------------------ passages (§5)


class Passage(Strict):
    """A citable unit of one source version. ``text`` is verbatim; ``text_sha256`` is its UTF-8 SHA-256."""

    id: PassageId
    locator: Str80
    heading: Str300 | None = None
    text: Annotated[str, StringConstraints(min_length=20, max_length=8000)]
    text_sha256: Sha256
    ordinal: Annotated[int, Field(ge=0)]

    @model_validator(mode="after")
    def _hash_matches(self) -> Passage:
        actual = hashlib.sha256(self.text.encode("utf-8")).hexdigest()
        if actual != self.text_sha256:
            raise ValueError(f"text_sha256 does not match the text (actual {actual})")
        return self


class PassageSet(Strict):
    """All passages cut from one source version (a ``passages`` YAML file)."""

    source_id: SourceId
    source_version: Annotated[int, Field(ge=1)]
    passages: Annotated[list[Passage], Field(min_length=1)]

    @field_validator("passages")
    @classmethod
    def _unique(cls, passages: list[Passage]) -> list[Passage]:
        ids = [p.id for p in passages]
        duplicates = sorted({i for i in ids if ids.count(i) > 1})
        if duplicates:
            raise ValueError(f"duplicate passage ids: {', '.join(duplicates)}")
        return passages
