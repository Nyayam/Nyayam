"""T-JG-05: property tests for the three-valued Condition evaluator (W03-03; KNOWLEDGE_MODEL §2.4).

Hypothesis generates expression trees and answer sets over three facts. The properties are the ones the
journey engine relies on:
- ``not`` is an involution, and De Morgan's laws hold;
- an unanswered fact (no key, or the API's ``"unknown"`` answer) is UNKNOWN, never FALSE, and
  answering more questions never overturns a definite result;
- each operator means what KNOWLEDGE_MODEL §2.4 says, with no type coercion.

Runs are derandomised and keep no example database, so CI and laptops check the same examples.
"""

from __future__ import annotations

import math
from typing import Any

import pytest
from hypothesis import given, settings
from hypothesis import strategies as st
from pydantic import ValidationError

from app.knowledge.conditions import UNKNOWN_ANSWER, Answer, Truth, evaluate
from app.knowledge.model import (
    AllOf,
    AnyOf,
    ClarifyingQuestion,
    ConditionExpression,
    NotOf,
    Predicate,
    QuestionKind,
    QuestionOption,
    predicates,
)

T, F, U = Truth.TRUE, Truth.FALSE, Truth.UNKNOWN

PROPERTY = settings(max_examples=300, derandomize=True, database=None, deadline=None)

FACTS = ("a", "b", "c")
NUMBERS = st.sampled_from([-2, -1, 0, 1, 2, 0.5, 1.0, 2.5])
SCALARS = st.one_of(st.sampled_from(["x", "y", "z"]), NUMBERS, st.booleans())
# What an answer can be: a known value, or the API's "Not sure" (API_SPECIFICATION §3).
ANSWER_VALUES = st.one_of(SCALARS, st.just(UNKNOWN_ANSWER))
ANSWERS = st.dictionaries(st.sampled_from(FACTS), ANSWER_VALUES, max_size=len(FACTS))


def _predicates(*, with_is_unknown: bool) -> st.SearchStrategy[Predicate]:
    fact = st.sampled_from(FACTS)
    options = [
        st.builds(
            lambda f, op, v: Predicate(fact=f, op=op, value=v), fact, st.sampled_from(["eq", "neq"]), SCALARS
        ),
        st.builds(
            lambda f, vs: Predicate(fact=f, op="in", value=vs),
            fact,
            st.lists(SCALARS, min_size=1, max_size=3),
        ),
        st.builds(
            lambda f, op, v: Predicate(fact=f, op=op, value=v),
            fact,
            st.sampled_from(["lt", "lte", "gt", "gte"]),
            NUMBERS,
        ),
    ]
    if with_is_unknown:
        options.append(st.builds(lambda f: Predicate(fact=f, op="is_unknown"), fact))
    return st.one_of(options)


def _expressions(*, with_is_unknown: bool = True) -> st.SearchStrategy[ConditionExpression]:
    def extend(children: st.SearchStrategy[Any]) -> st.SearchStrategy[Any]:
        some = st.lists(children, min_size=1, max_size=3)
        return st.one_of(
            st.builds(lambda xs: AllOf(all=xs), some),
            st.builds(lambda xs: AnyOf(any=xs), some),
            st.builds(lambda x: NotOf(not_=x), children),
        )

    return st.recursive(_predicates(with_is_unknown=with_is_unknown), extend, max_leaves=10)


EXPRESSIONS = _expressions()
# is_unknown asks *whether* a fact is answered, so it is the one operator that may change its mind when an
# answer arrives. The monotonicity properties hold for every expression without it.
MONOTONE_EXPRESSIONS = _expressions(with_is_unknown=False)


def p(fact: str, op: str, value: Any = None) -> Predicate:
    return Predicate(fact=fact, op=op, value=value)


# ------------------------------------------------------------------------ logic laws


@PROPERTY
@given(EXPRESSIONS, ANSWERS)
def test_double_negation_is_identity(e: ConditionExpression, answers: dict[str, Answer]) -> None:
    assert evaluate(NotOf(not_=NotOf(not_=e)), answers) is evaluate(e, answers)


@PROPERTY
@given(EXPRESSIONS, ANSWERS)
def test_negation_swaps_true_and_false_and_keeps_unknown(
    e: ConditionExpression, answers: dict[str, Answer]
) -> None:
    flipped = {T: F, F: T, U: U}
    assert evaluate(NotOf(not_=e), answers) is flipped[evaluate(e, answers)]


@PROPERTY
@given(st.lists(EXPRESSIONS, min_size=1, max_size=3), ANSWERS)
def test_de_morgan(xs: list[ConditionExpression], answers: dict[str, Answer]) -> None:
    negated = [NotOf(not_=x) for x in xs]
    assert evaluate(NotOf(not_=AllOf(all=xs)), answers) is evaluate(AnyOf(any=negated), answers)
    assert evaluate(NotOf(not_=AnyOf(any=xs)), answers) is evaluate(AllOf(all=negated), answers)


@PROPERTY
@given(st.lists(EXPRESSIONS, min_size=1, max_size=4), st.randoms(use_true_random=False), ANSWERS)
def test_combinators_ignore_order_and_repetition(
    xs: list[ConditionExpression], rnd: Any, answers: dict[str, Answer]
) -> None:
    shuffled = list(xs)
    rnd.shuffle(shuffled)
    repeated = [*xs, xs[0]]
    for combine in (lambda ys: AllOf(all=ys), lambda ys: AnyOf(any=ys)):
        expected = evaluate(combine(xs), answers)
        assert evaluate(combine(shuffled), answers) is expected
        assert evaluate(combine(repeated), answers) is expected


@PROPERTY
@given(EXPRESSIONS, ANSWERS)
def test_a_combinator_of_one_is_its_child(e: ConditionExpression, answers: dict[str, Answer]) -> None:
    assert evaluate(AllOf(all=[e]), answers) is evaluate(e, answers)
    assert evaluate(AnyOf(any=[e]), answers) is evaluate(e, answers)


# ------------------------------------------------------------------------ unknown propagation


@PROPERTY
@given(MONOTONE_EXPRESSIONS)
def test_with_no_answers_everything_is_unknown(e: ConditionExpression) -> None:
    assert evaluate(e, {}) is U
    assert evaluate(e, dict.fromkeys(FACTS, UNKNOWN_ANSWER)) is U


@PROPERTY
@given(EXPRESSIONS, ANSWERS, st.sampled_from(FACTS))
def test_the_unknown_answer_is_the_same_as_no_answer(
    e: ConditionExpression, answers: dict[str, Answer], fact: str
) -> None:
    # API_SPECIFICATION §3: "unknown" is always an allowed answer. It must not count as a value.
    without = {k: v for k, v in answers.items() if k != fact}
    assert evaluate(e, {**without, fact: UNKNOWN_ANSWER}) is evaluate(e, without)


@PROPERTY
@given(MONOTONE_EXPRESSIONS, ANSWERS, st.data())
def test_more_answers_never_overturn_a_definite_result(
    e: ConditionExpression, answers: dict[str, Answer], data: st.DataObject
) -> None:
    # Answer the questions that were unanswered (missing or "unknown") and keep every known answer. New
    # answers are drawn mostly from the values the expression tests, so that they can flip a predicate.
    tested = [v for q in predicates(e) for v in (q.value if isinstance(q.value, list) else [q.value])]
    new_value = st.one_of(st.sampled_from(tested), SCALARS)
    unanswered = [f for f in FACTS if answers.get(f, UNKNOWN_ANSWER) == UNKNOWN_ANSWER]
    later = {f: data.draw(new_value) for f in unanswered}
    before = evaluate(e, answers)
    after = evaluate(e, {**answers, **later})
    if before is not U:
        assert after is before


@PROPERTY
@given(MONOTONE_EXPRESSIONS, st.fixed_dictionaries({f: NUMBERS for f in FACTS}))
def test_numeric_answers_to_every_fact_give_a_definite_result(
    e: ConditionExpression, answers: dict[str, Answer]
) -> None:
    assert evaluate(e, answers) is not U


@PROPERTY
@given(EXPRESSIONS, ANSWERS)
def test_evaluation_is_pure(e: ConditionExpression, answers: dict[str, Answer]) -> None:
    copy = dict(answers)
    first = evaluate(e, answers)
    assert evaluate(e, answers) is first
    assert answers == copy


# ------------------------------------------------------------------------ operator semantics


@PROPERTY
@given(st.sampled_from(FACTS), ANSWERS)
def test_is_unknown_is_true_exactly_when_the_fact_is_unanswered(
    fact: str, answers: dict[str, Answer]
) -> None:
    unanswered = answers.get(fact, UNKNOWN_ANSWER) == UNKNOWN_ANSWER
    assert evaluate(p(fact, "is_unknown"), answers) is (T if unanswered else F)


@PROPERTY
@given(SCALARS, SCALARS)
def test_neq_is_the_negation_of_eq_for_an_answered_fact(answer: Answer, value: Answer) -> None:
    answers = {"a": answer}
    assert evaluate(p("a", "neq", value), answers) is ~evaluate(p("a", "eq", value), answers)


@PROPERTY
@given(SCALARS, st.lists(SCALARS, min_size=1, max_size=4))
def test_in_is_any_of_eq(answer: Answer, values: list[Answer]) -> None:
    answers = {"a": answer}
    any_eq = AnyOf(any=[p("a", "eq", v) for v in values])
    assert evaluate(p("a", "in", values), answers) is evaluate(any_eq, answers)


@PROPERTY
@given(NUMBERS, NUMBERS)
def test_ordering_matches_number_comparison(answer: int | float, value: int | float) -> None:
    answers = {"n": answer}
    expected = {"lt": answer < value, "lte": answer <= value, "gt": answer > value, "gte": answer >= value}
    for op, holds in expected.items():
        assert evaluate(p("n", op, value), answers) is Truth.of(holds)


@PROPERTY
@given(
    st.one_of(st.sampled_from(["x", "730"]), st.booleans()),
    NUMBERS,
    st.sampled_from(["lt", "lte", "gt", "gte"]),
)
def test_ordering_against_a_non_number_is_unknown(answer: Answer, value: int | float, op: str) -> None:
    # A type mismatch is prevented by rule G6. If it happens anyway it is "may apply", never a silent FALSE.
    assert evaluate(p("n", op, value), {"n": answer}) is U


@pytest.mark.parametrize(
    ("predicate", "answer", "expected"),
    [
        # bool is not a number here: Python's True == 1 must not leak into legal conditions.
        (p("a", "eq", True), 1, F),
        (p("a", "eq", 1), True, F),
        (p("a", "eq", False), 0, F),
        (p("a", "neq", 1), True, T),
        (p("a", "in", [1, 2]), True, F),
        (p("a", "in", [True]), 1, F),
        (p("a", "eq", True), True, T),
        # Numbers compare by value; strings never become numbers.
        (p("a", "eq", 1), 1.0, T),
        (p("a", "eq", 730), "730", F),
        (p("a", "eq", "unknown"), "unknown", U),
        (p("a", "lt", 1), True, U),
    ],
)
def test_values_are_compared_without_coercion(predicate: Predicate, answer: Answer, expected: Truth) -> None:
    assert evaluate(predicate, {"a": answer, "n": answer}) is expected


@pytest.mark.parametrize("bad", [math.nan, math.inf, -math.inf])
def test_ordering_with_a_non_finite_number_is_unknown(bad: float) -> None:
    # YAML can spell .nan and .inf. Every comparison with NaN is false, so it would be a silent FALSE.
    assert evaluate(p("n", "lt", bad), {"n": 1}) is U
    assert evaluate(p("n", "gte", 1), {"n": bad}) is U


@pytest.mark.parametrize("kind", ["single_choice", "amount_band", "date_band"])
def test_an_authored_option_cannot_be_the_reserved_not_sure_answer(kind: QuestionKind) -> None:
    # The API adds "unknown" ("Not sure") to every question, and the evaluator reads it as no answer. An
    # authored option with that value could never make a condition TRUE, and G6 would accept `eq "unknown"`.
    with pytest.raises(ValidationError, match="reserved"):
        ClarifyingQuestion(
            key="paid_how",
            text="Fixture?",
            kind=kind,
            options=[
                QuestionOption(value="cash", label="Cash"),
                QuestionOption(value=UNKNOWN_ANSWER, label="Something else"),
            ],
            required=True,
            why_we_ask="Fixture.",
        )
