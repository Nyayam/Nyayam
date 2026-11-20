"""Three-valued evaluation of Condition expressions (KNOWLEDGE_MODEL §2.4).

A fact that has no answer is *unknown*, never false. A fact is unanswered when its key is missing or its
answer is ``"unknown"``, the "Not sure" answer the API always allows (API_SPECIFICATION §3). ``all``,
``any`` and ``not`` follow Kleene's three-valued logic. The evaluator is pure and has no scripting: it
walks the typed expression tree.

Values are compared without coercion. A string equals only a string, a bool only a bool, and a number
(int or float) equals a number of the same value. So Python's ``True == 1`` never leaks into a legal
condition. An ordering needs two finite numbers. Anything else is UNKNOWN ("may apply"), never a silent
FALSE.

Graph rule G7 (dead-end check) and, from W04-05, the journey engine use this module. The journey engine may
import ``app.knowledge`` (import contract C1 forbids only the ML modules). Property tests: T-JG-05,
``tests/test_knowledge_conditions.py``.
"""

from __future__ import annotations

import math
from collections.abc import Mapping
from enum import Enum
from typing import TypeGuard

from app.knowledge.model import UNKNOWN_ANSWER as UNKNOWN_ANSWER  # re-exported: one definition, in the model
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


def _is_number(value: object) -> TypeGuard[int | float]:
    return isinstance(value, int | float) and not isinstance(value, bool)


def _kind(value: object) -> str:
    if isinstance(value, bool):
        return "bool"
    return "number" if _is_number(value) else type(value).__name__


def same_value(answer: object, value: object) -> bool:
    """Equality without coercion; G6 uses it too, so that it accepts exactly the values that can match."""
    return _kind(answer) == _kind(value) and answer == value


def _unanswered(fact: str, answers: Mapping[str, Answer]) -> bool:
    answer = answers.get(fact, UNKNOWN_ANSWER)
    return isinstance(answer, str) and answer == UNKNOWN_ANSWER


def _predicate(p: Predicate, answers: Mapping[str, Answer]) -> Truth:
    if _unanswered(p.fact, answers):
        return Truth.TRUE if p.op == "is_unknown" else Truth.UNKNOWN
    answer = answers[p.fact]
    match p.op:
        case "is_unknown":
            return Truth.FALSE
        case "eq":
            return Truth.of(same_value(answer, p.value))
        case "neq":
            return Truth.of(not same_value(answer, p.value))
        case "in":
            return Truth.of(isinstance(p.value, list) and any(same_value(answer, v) for v in p.value))
        case _:
            # Ordering needs two finite numbers. A type mismatch is prevented by rule G6; if it happens anyway
            # the result is UNKNOWN ("may apply"), never a silent FALSE. NaN compares false with everything.
            a, b = answer, p.value
            if _is_number(a) and _is_number(b) and math.isfinite(a) and math.isfinite(b):
                return Truth.of({"lt": a < b, "lte": a <= b, "gt": a > b, "gte": a >= b}[p.op])
            return Truth.UNKNOWN


def evaluate(expression: ConditionExpression, answers: Mapping[str, Answer]) -> Truth:
    """Evaluate ``expression`` against closed-choice ``answers``.

    A missing key or the answer ``"unknown"`` means the fact is unanswered.
    """
    if isinstance(expression, Predicate):
        return _predicate(expression, answers)
    if isinstance(expression, AllOf):
        return conjunction([evaluate(e, answers) for e in expression.all])
    if isinstance(expression, AnyOf):
        return disjunction([evaluate(e, answers) for e in expression.any])
    if isinstance(expression, NotOf):
        return ~evaluate(expression.not_, answers)
    raise TypeError(f"not a condition expression: {type(expression).__name__}")
