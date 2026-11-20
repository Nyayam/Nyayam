"""Graph integrity rules G1-G9 (KNOWLEDGE_MODEL §3.2) as pure functions over a snapshot (W02-06).

A *snapshot* is a set of knowledge objects with one version per id, plus the passage ids of each source
version. It is either a set of YAML drafts (``ks validate``, CI) or a release candidate (W05-01). Every
rule returns a list of violations and never raises on bad content.

Two modes:

* **draft** (default): the structure must be sound; cited Sources may still be drafts, but not superseded or
  withdrawn.
* **release**: in addition, every object must be ``published`` with no open ``verify:`` items, and G4 needs
  a *published* Source.

Interpretations recorded here (the spec leaves them implicit):

* ``REF``: every referenced id (relations, ``life_events``, ``entry_step``, ``applies_if``, ``amended_by``)
  exists in the snapshot and has the expected type. G1-G9 assume it.
* G1 also checks that the single ``HAS_PROCEDURE`` edge points at ``payload.entry_step``.
* G6 also checks values: ``eq``/``neq``/``in`` must use a value the question can take, and
  ``lt``/``lte``/``gt``/``gte`` need a question whose answers are numbers. A value that no answer can take
  is a dead condition.
* G7: a *decision point* is a Procedure with two or more ``NEXT_STEP`` edges. A branch applies when the
  edge's ``applies_if`` Condition and the target step's own ``APPLIES_IF`` Condition both hold. For every
  combination of answers to the facts involved (each question's answers, plus "not answered"):
  - if every fact is answered, at least one branch must be TRUE;
  - if some fact is unanswered, at least one branch must be TRUE or UNKNOWN. An UNKNOWN branch is shown as
    "may apply - check ..." (§2.4), and an explicit ``is_unknown`` branch evaluates TRUE.
* G8 applies to every object in the snapshot, not only published ones: a draft that cites a superseded or
  withdrawn Source can never be published.
"""

from __future__ import annotations

import itertools
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass, field
from typing import cast

from app.knowledge.conditions import Answer, Truth, conjunction, evaluate, same_value
from app.knowledge.model import (
    Condition,
    ConditionExpression,
    KnowledgeObjectBase,
    LifeEvent,
    ObjectType,
    PassageSet,
    Procedure,
    PubStatus,
    RelType,
    Source,
    predicates,
    type_of_id,
)

MAX_COMBINATIONS = 100_000  # §3.2 expects at most 1,024; this bound only stops pathological content
_UNANSWERED = object()


@dataclass(frozen=True, order=True)
class Violation:
    rule: str
    object_id: str
    message: str


@dataclass(frozen=True)
class Snapshot:
    objects: Mapping[str, KnowledgeObjectBase]
    passages: Mapping[tuple[str, int], frozenset[str]] = field(default_factory=dict)

    @classmethod
    def build(
        cls, objects: Iterable[KnowledgeObjectBase], passage_sets: Iterable[PassageSet] = ()
    ) -> tuple[Snapshot, list[Violation]]:
        """Index objects by id. A second object with the same id is a ``DUP`` violation and is dropped."""
        index: dict[str, KnowledgeObjectBase] = {}
        problems: list[Violation] = []
        for obj in objects:
            if obj.id in index:
                problems.append(Violation("DUP", obj.id, "the same id appears more than once in the set"))
            else:
                index[obj.id] = obj
        passages: dict[tuple[str, int], frozenset[str]] = {}
        for ps in passage_sets:
            key = (ps.source_id, ps.source_version)
            if key in passages:
                problems.append(Violation("DUP", ps.source_id, f"passages for version {key[1]} given twice"))
            passages[key] = frozenset(p.id for p in ps.passages)
        return cls(index, passages), problems

    def of_type[T: KnowledgeObjectBase](self, cls: type[T]) -> list[T]:
        return sorted((o for o in self.objects.values() if isinstance(o, cls)), key=lambda o: o.id)

    def get[T: KnowledgeObjectBase](self, object_id: str, cls: type[T]) -> T | None:
        obj = self.objects.get(object_id)
        return obj if isinstance(obj, cls) else None

    def condition_of(self, obj: KnowledgeObjectBase) -> Condition | None:
        """The object's own APPLIES_IF Condition, if any."""
        for relation in obj.relations_of(RelType.APPLIES_IF):
            return self.get(relation.to, Condition)
        return None


# ------------------------------------------------------------------------ REF / REL


def ref_targets_exist(s: Snapshot) -> list[Violation]:
    out: list[Violation] = []

    def expect(owner: str, target: str, kind: ObjectType, what: str) -> None:
        obj = s.objects.get(target)
        if obj is None:
            out.append(Violation("REF", owner, f"{what} {target} is not in the set"))
        elif obj.object_type is not kind:
            out.append(Violation("REF", owner, f"{what} {target} is a {obj.object_type}, expected {kind}"))

    for obj in s.objects.values():
        for le in obj.life_events:
            expect(obj.id, le, ObjectType.LIFE_EVENT, "life event")
        for relation in obj.relations:
            kind = type_of_id(relation.to)
            if kind is not None:
                expect(obj.id, relation.to, kind, f"{relation.type} target")
            if relation.applies_if:
                expect(obj.id, relation.applies_if, ObjectType.CONDITION, "NEXT_STEP applies_if")
        if isinstance(obj, LifeEvent):
            expect(obj.id, obj.payload.entry_step, ObjectType.PROCEDURE, "entry_step")
            for related in obj.payload.related_life_events:
                expect(obj.id, related, ObjectType.LIFE_EVENT, "related life event")
        if isinstance(obj, Source):
            for newer in obj.payload.amended_by:
                expect(obj.id, newer, ObjectType.SOURCE, "amended_by")
    return out


def rel_release_ready(s: Snapshot) -> list[Violation]:
    out: list[Violation] = []
    for obj in s.objects.values():
        if obj.status is not PubStatus.PUBLISHED:
            out.append(
                Violation("REL", obj.id, f"a release may contain only published objects (is {obj.status})")
            )
        if obj.verify:
            out.append(Violation("REL", obj.id, f"{len(obj.verify)} open verify: item(s)"))
    return out


# ------------------------------------------------------------------------ G1-G3 (journey graph)


def _entries(s: Snapshot, le: LifeEvent) -> list[str]:
    """Candidate entry steps: ``entry_step`` and every HAS_PROCEDURE target that is a Procedure.

    G1 reports when these disagree; the other rules walk from all of them, so one G1 defect does not
    cascade into G3 reports for every step.
    """
    candidates = [le.payload.entry_step, *(r.to for r in le.relations_of(RelType.HAS_PROCEDURE))]
    return [c for c in dict.fromkeys(candidates) if s.get(c, Procedure)]


def _next_steps(s: Snapshot, step_id: str) -> list[str]:
    step = s.get(step_id, Procedure)
    if step is None:
        return []
    edges = sorted(step.relations_of(RelType.NEXT_STEP), key=lambda r: (r.order is None, r.order, r.to))
    return [r.to for r in edges if s.get(r.to, Procedure)]


def g1_single_entry(s: Snapshot) -> list[Violation]:
    out: list[Violation] = []
    for le in s.of_type(LifeEvent):
        edges = le.relations_of(RelType.HAS_PROCEDURE)
        if len(edges) != 1:
            out.append(Violation("G1", le.id, f"needs exactly one HAS_PROCEDURE edge, has {len(edges)}"))
        elif edges[0].to != le.payload.entry_step:
            out.append(
                Violation(
                    "G1",
                    le.id,
                    f"HAS_PROCEDURE -> {edges[0].to} differs from entry_step {le.payload.entry_step}",
                )
            )
    return out


def _cycles_from(s: Snapshot, entry: str) -> list[list[str]]:
    """Every NEXT_STEP cycle met by a depth-first walk from ``entry`` (iterative, no recursion limit)."""
    cycles: list[list[str]] = []
    on_path: list[str] = [entry]
    finished: set[str] = set()
    stack = [iter(_next_steps(s, entry))]
    while stack:
        nxt = next(stack[-1], None)
        if nxt is None:
            stack.pop()
            finished.add(on_path.pop())
        elif nxt in on_path:
            cycles.append([*on_path[on_path.index(nxt) :], nxt])
        elif nxt not in finished:
            on_path.append(nxt)
            stack.append(iter(_next_steps(s, nxt)))
    return cycles


def g2_acyclic(s: Snapshot) -> list[Violation]:
    out: list[Violation] = []
    reported: set[frozenset[str]] = set()
    for le in s.of_type(LifeEvent):
        for cycle in (c for entry in _entries(s, le) for c in _cycles_from(s, entry)):
            if frozenset(cycle) not in reported:
                reported.add(frozenset(cycle))
                out.append(Violation("G2", le.id, "NEXT_STEP cycle: " + " -> ".join(cycle)))
    return out


def reachable_steps(s: Snapshot) -> set[str]:
    seen: set[str] = set()
    stack = [e for le in s.of_type(LifeEvent) for e in _entries(s, le)]
    while stack:
        node = stack.pop()
        if node not in seen:
            seen.add(node)
            stack.extend(_next_steps(s, node))
    return seen


def g3_no_orphan_steps(s: Snapshot) -> list[Violation]:
    reachable = reachable_steps(s)
    return [
        Violation("G3", p.id, "not reachable from any life event's entry step")
        for p in s.of_type(Procedure)
        if p.id not in reachable
    ]


# ------------------------------------------------------------------------ G4, G5, G8 (citations)


def g4_cites_a_source(s: Snapshot, *, release: bool = False) -> list[Violation]:
    out: list[Violation] = []
    for obj in sorted(s.objects.values(), key=lambda o: o.id):
        if obj.object_type is ObjectType.SOURCE:
            continue
        sources = [src for r in obj.cites() if (src := s.get(r.to, Source))]
        if release:
            usable = [src for src in sources if src.status is PubStatus.PUBLISHED]
            need = "a published Source"
        else:
            usable = [src for src in sources if src.status not in (PubStatus.SUPERSEDED, PubStatus.WITHDRAWN)]
            need = "a Source that is not superseded or withdrawn"
        if not usable:
            out.append(Violation("G4", obj.id, f"needs at least one CITES to {need}"))
    return out


def g5_passage_in_current_version(s: Snapshot) -> list[Violation]:
    out: list[Violation] = []
    for obj in sorted(s.objects.values(), key=lambda o: o.id):
        for r in obj.cites():
            src = s.get(r.to, Source)
            if r.passage_id is None or src is None:
                continue
            known = s.passages.get((src.id, src.version))
            if known is None:
                out.append(Violation("G5", obj.id, f"no passages loaded for {src.id} version {src.version}"))
            elif r.passage_id not in known:
                out.append(
                    Violation(
                        "G5", obj.id, f"passage {r.passage_id} is not in {src.id} version {src.version}"
                    )
                )
    return out


def g8_no_outdated_citation(s: Snapshot) -> list[Violation]:
    out: list[Violation] = []
    for obj in sorted(s.objects.values(), key=lambda o: o.id):
        for r in obj.cites():
            src = s.get(r.to, Source)
            if src is not None and src.status in (PubStatus.SUPERSEDED, PubStatus.WITHDRAWN):
                out.append(Violation("G8", obj.id, f"cites {src.id}, which is {src.status}"))
    return out


# ------------------------------------------------------------------------ G6, G9 (questions)


def _answers_by_fact(s: Snapshot, life_event_ids: Iterable[str]) -> dict[str, set[Answer]]:
    """Closed answer set per fact key, over the given life events."""
    answers: dict[str, set[Answer]] = {}
    for le_id in life_event_ids:
        le = s.get(le_id, LifeEvent)
        for q in le.payload.clarifying_questions if le else []:
            answers.setdefault(q.key, set()).update(q.answer_values())
    return answers


def _is_number(value: object) -> bool:
    return isinstance(value, int | float) and not isinstance(value, bool)


def _possible(value: object, domain: set[Answer]) -> bool:
    # Not ``value in domain``: Python's True == 1 would accept a value that the evaluator never matches.
    return any(same_value(answer, value) for answer in domain)


def g6_known_facts(s: Snapshot) -> list[Violation]:
    out: list[Violation] = []
    for cond in s.of_type(Condition):
        facts = _answers_by_fact(s, cond.life_events)
        for p in predicates(cond.payload.expression):
            if p.fact not in facts:
                out.append(
                    Violation(
                        "G6", cond.id, f"fact {p.fact!r} is not a question of {', '.join(cond.life_events)}"
                    )
                )
                continue
            domain = facts[p.fact]
            if p.op in ("eq", "neq") and not _possible(p.value, domain):
                out.append(Violation("G6", cond.id, f"{p.fact} {p.op} {p.value!r}: not a possible answer"))
            elif (
                p.op == "in"
                and isinstance(p.value, list)
                and (bad := [v for v in p.value if not _possible(v, domain)])
            ):
                out.append(Violation("G6", cond.id, f"{p.fact} in {bad!r}: not possible answers"))
            elif p.op in ("lt", "lte", "gt", "gte") and not all(_is_number(v) for v in domain):
                out.append(
                    Violation("G6", cond.id, f"{p.fact} {p.op}: the question's answers are not numbers")
                )
    return out


def g9_questions_used(s: Snapshot) -> list[Violation]:
    out: list[Violation] = []
    for le in s.of_type(LifeEvent):
        used = {
            p.fact
            for cond in s.of_type(Condition)
            if le.id in cond.life_events
            for p in predicates(cond.payload.expression)
        }
        for q in le.payload.clarifying_questions:
            if q.key not in used:
                out.append(Violation("G9", le.id, f"question {q.key!r} is not used by any Condition"))
    return out


# ------------------------------------------------------------------------ G7 (no dead ends)


def _branch_expressions(s: Snapshot, step: Procedure) -> list[list[ConditionExpression]]:
    branches: list[list[ConditionExpression]] = []
    for edge in step.relations_of(RelType.NEXT_STEP):
        target = s.get(edge.to, Procedure)
        if target is None:
            continue  # REF reports it
        guards: list[ConditionExpression] = []
        if edge.applies_if and (cond := s.get(edge.applies_if, Condition)):
            guards.append(cond.payload.expression)
        if own := s.condition_of(target):
            guards.append(own.payload.expression)
        branches.append(guards)
    return branches


def g7_no_dead_end(s: Snapshot) -> list[Violation]:
    out: list[Violation] = []
    for step in s.of_type(Procedure):
        if len(step.relations_of(RelType.NEXT_STEP)) < 2:
            continue
        branches = _branch_expressions(s, step)
        facts = sorted({p.fact for guards in branches for g in guards for p in predicates(g)})
        for le_id in step.life_events:
            domain = _answers_by_fact(s, [le_id])
            choices = [[*sorted(domain.get(f, set()), key=repr), _UNANSWERED] for f in facts]
            total = 1
            for c in choices:
                total *= len(c)
            if total > MAX_COMBINATIONS:
                out.append(Violation("G7", step.id, f"{total} answer combinations exceed the check limit"))
                continue
            for combo in itertools.product(*choices):
                answers: dict[str, Answer] = {
                    f: cast(Answer, v) for f, v in zip(facts, combo, strict=True) if v is not _UNANSWERED
                }
                results = [conjunction([evaluate(g, answers) for g in guards]) for guards in branches]
                ok = Truth.TRUE in results or (len(answers) < len(facts) and Truth.UNKNOWN in results)
                if not ok:
                    shown = ", ".join(f"{f}={answers.get(f, 'unanswered')!r}" for f in facts) or "no answers"
                    out.append(
                        Violation("G7", step.id, f"dead end for {le_id} when {shown}: no branch applies")
                    )
                    break
    return out


# ------------------------------------------------------------------------ all rules


def _rules(release: bool) -> dict[str, Callable[[Snapshot], list[Violation]]]:
    return {
        "REF": ref_targets_exist,
        "G1": g1_single_entry,
        "G2": g2_acyclic,
        "G3": g3_no_orphan_steps,
        "G4": lambda s: g4_cites_a_source(s, release=release),
        "G5": g5_passage_in_current_version,
        "G6": g6_known_facts,
        "G7": g7_no_dead_end,
        "G8": g8_no_outdated_citation,
        "G9": g9_questions_used,
    }


RULE_IDS = ("DUP", "REF", "REL", "G1", "G2", "G3", "G4", "G5", "G6", "G7", "G8", "G9")


def check(snapshot: Snapshot, *, release: bool = False) -> list[Violation]:
    """Run every rule and return all violations, sorted by rule then object id."""
    out: list[Violation] = []
    if release:
        out.extend(rel_release_ready(snapshot))
    for rule in _rules(release).values():
        out.extend(rule(snapshot))
    return sorted(
        out, key=lambda v: (RULE_IDS.index(v.rule) if v.rule in RULE_IDS else 99, v.object_id, v.message)
    )
