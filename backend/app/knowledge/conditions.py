"""Three-valued evaluation of Condition expressions (KNOWLEDGE_MODEL §2.4).

A fact that has no answer is *unknown*, never false. ``all``, ``any`` and ``not`` follow Kleene's
three-valued logic. The evaluator is pure and has no scripting: it walks the typed expression tree.

Week 2 needs it for graph rule G7 (dead-end check). W03-03 adds property tests and wires it into the journey
engine, which may import ``app.knowledge`` (import contract C1 forbids only the ML modules).
"""

from __future__ import annotations

from collections.abc import Mapping
from enum import Enum

from app.knowledge.model import AllOf, AnyOf, ConditionExpression, NotOf, Predicate

Answer = str | int | float | bool


class Truth(Enum):
    TRUE = "true"
    FALSE = "false"
    UNKNOWN = "unknown"

    @staticmethod
    def of(value: bool) -> Truth:
        return Truth.TRUE if value else Truth.FALSE

    def __invert__(self) -> Truth:
        if self is Truth.UNKNOWN:
            return self
        return Truth.FALSE if self is Truth.TRUE else Truth.TRUE


def conjunction(values: list[Truth]) -> Truth:
    if Truth.FALSE in values:
        return Truth.FALSE
    return Truth.UNKNOWN if Truth.UNKNOWN in values else Truth.TRUE


def disjunction(values: list[Truth]) -> Truth:
    if Truth.TRUE in values:
        return Truth.TRUE
    return Truth.UNKNOWN if Truth.UNKNOWN in values else Truth.FALSE


def _is_number(value: object) -> bool:
    return isinstance(value, int | float) and not isinstance(value, bool)


def _predicate(p: Predicate, answers: Mapping[str, Answer]) -> Truth:
    if p.fact not in answers:
        return Truth.TRUE if p.op == "is_unknown" else Truth.UNKNOWN
    answer = answers[p.fact]
    match p.op:
        case "is_unknown":
            return Truth.FALSE
        case "eq":
            return Truth.of(answer == p.value)
        case "neq":
            return Truth.of(answer != p.value)
        case "in":
            return Truth.of(isinstance(p.value, list) and answer in p.value)
        case _:
            # Ordering needs two numbers. A type mismatch is prevented by rule G6; if it happens anyway the
            # result is UNKNOWN ("may apply"), never a silent FALSE.
            if not (_is_number(answer) and _is_number(p.value)):
                return Truth.UNKNOWN
            a, b = float(answer), float(p.value)  # type: ignore[arg-type]
            return Truth.of({"lt": a < b, "lte": a <= b, "gt": a > b, "gte": a >= b}[p.op])


def evaluate(expression: ConditionExpression, answers: Mapping[str, Answer]) -> Truth:
    """Evaluate ``expression`` against closed-choice ``answers`` (missing key = unknown)."""
    if isinstance(expression, Predicate):
        return _predicate(expression, answers)
    if isinstance(expression, AllOf):
        return conjunction([evaluate(e, answers) for e in expression.all])
    if isinstance(expression, AnyOf):
        return disjunction([evaluate(e, answers) for e in expression.any])
    if isinstance(expression, NotOf):
        return ~evaluate(expression.not_, answers)
    raise TypeError(f"not a condition expression: {type(expression).__name__}")
