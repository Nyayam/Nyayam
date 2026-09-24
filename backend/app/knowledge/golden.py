"""Golden-journey format (W02-11; handoff H4 between WS4 and WS6; test T-JG-01).

A golden journey is a named scenario that the legal-knowledge owner writes by hand: the life event, the
citizen's closed-choice answers, and the exact journey the engine must return. The journey engine (W03-W05)
is tested against these files; until then ``ks validate`` checks that every scenario refers to real
objects, answers and relations in the knowledge set (rule ``GJ``).

Expected step fields follow the approved contract: ``applicability`` is ``applies``, ``may_apply`` or
``already_done`` (DEC-018, DEC-019); ``applies_because`` lists the Conditions that made a step apply (A2).
"""

from __future__ import annotations

from datetime import date
from typing import Annotated, Literal

from pydantic import Field, StringConstraints, model_validator

from app.knowledge.integrity import Snapshot, Violation
from app.knowledge.model import (
    Authority,
    Condition,
    ConditionId,
    Document,
    FactKey,
    LifeEvent,
    LifeEventId,
    Procedure,
    ProcedureId,
    RelType,
    Str80,
    Str120,
    Str600,
    Strict,
    Timeline,
)

ScenarioId = Annotated[str, StringConstraints(pattern=r"^S[0-9]{1,3}[a-z]?$")]
Applicability = Literal["applies", "may_apply", "already_done"]


class ExpectedAuthority(Strict):
    id: Annotated[str, StringConstraints(pattern=r"^AU-[A-Z]{2,4}-\d{4}$")]
    role: Literal["receives", "decides", "helps"]


class ExpectedStep(Strict):
    id: ProcedureId
    applicability: Applicability
    unknown_facts: list[FactKey] = Field(default_factory=list)
    applies_because: list[ConditionId] = Field(default_factory=list)
    documents: list[Annotated[str, StringConstraints(pattern=r"^DOC-[A-Z]{2,4}-\d{4}$")]] = Field(
        default_factory=list
    )
    authorities: list[ExpectedAuthority] = Field(default_factory=list)
    timelines: list[Annotated[str, StringConstraints(pattern=r"^TL-[A-Z]{2,4}-\d{4}$")]] = Field(
        default_factory=list
    )

    @model_validator(mode="after")
    def _unknown_only_when_may_apply(self) -> ExpectedStep:
        if self.unknown_facts and self.applicability != "may_apply":
            raise ValueError("unknown_facts is only for a may_apply step")
        if self.applicability == "may_apply" and not self.unknown_facts:
            raise ValueError("a may_apply step names the unknown_facts it depends on")
        return self


class ExpectedJourney(Strict):
    steps: Annotated[list[ExpectedStep], Field(min_length=1)]
    decision_points: list[ProcedureId] = Field(default_factory=list)
    rights: list[Annotated[str, StringConstraints(pattern=r"^RT-[A-Z]{2,4}-\d{4}$")]] = Field(
        default_factory=list
    )
    duties: list[Annotated[str, StringConstraints(pattern=r"^DU-[A-Z]{2,4}-\d{4}$")]] = Field(
        default_factory=list
    )

    @model_validator(mode="after")
    def _consistent(self) -> ExpectedJourney:
        ids = [s.id for s in self.steps]
        if len(set(ids)) != len(ids):
            raise ValueError("a step appears twice in the expected journey")
        if missing := [d for d in self.decision_points if d not in ids]:
            raise ValueError(f"decision_points not among the steps: {', '.join(missing)}")
        return self


class SignOff(Strict):
    """WS4 sign-off (W04-07). A signed scenario may change only in a reviewed PR."""

    status: Literal["draft", "signed"]
    by: Str80 | None = None
    on: date | None = None

    @model_validator(mode="after")
    def _signed_needs_who_and_when(self) -> SignOff:
        if self.status == "signed" and (self.by is None or self.on is None):
            raise ValueError("a signed scenario needs 'by' and 'on'")
        return self


class GoldenJourney(Strict):
    scenario: ScenarioId
    title: Str120
    life_event: LifeEventId
    answers: dict[FactKey, str | int] = Field(default_factory=dict)  # omitted question = not answered
    expected: ExpectedJourney
    sign_off: SignOff
    notes: Str600 | None = None


def check_golden(g: GoldenJourney, s: Snapshot) -> list[Violation]:
    """Rule GJ: the scenario refers only to objects, answers and relations that exist in the set."""
    out: list[Violation] = []
    who = f"{g.life_event}/{g.scenario}"

    def bad(message: str) -> None:
        out.append(Violation("GJ", who, message))

    le = s.get(g.life_event, LifeEvent)
    if le is None:
        return [Violation("GJ", who, f"life event {g.life_event} is not in the set")]
    questions = {q.key: q for q in le.payload.clarifying_questions}
    for fact, value in g.answers.items():
        if fact not in questions:
            bad(f"answer {fact!r} is not a question of {le.id}")
        elif value not in questions[fact].answer_values():
            bad(f"answer {fact}={value!r} is not a possible answer")
    for step in g.expected.steps:
        proc = s.get(step.id, Procedure)
        if proc is None:
            bad(f"step {step.id} is not a Procedure in the set")
            continue
        if le.id not in proc.life_events:
            bad(f"step {step.id} does not belong to {le.id}")
        targets = {rel: {r.to for r in proc.relations_of(rel)} for rel in RelType}
        roles = {r.to: r.role for r in proc.relations_of(RelType.HANDLED_BY)}
        for fact in step.unknown_facts:
            if fact not in questions:
                bad(f"{step.id}: unknown fact {fact!r} is not a question of {le.id}")
            elif fact in g.answers:
                bad(f"{step.id}: {fact!r} is answered in this scenario, so it cannot be unknown")
        for cond in step.applies_because:
            if s.get(cond, Condition) is None:
                bad(f"{step.id}: applies_because {cond} is not a Condition in the set")
        for doc in step.documents:
            if s.get(doc, Document) is None or doc not in targets[RelType.REQUIRES]:
                bad(f"{step.id}: document {doc} is not REQUIRES of this step")
        for au in step.authorities:
            if s.get(au.id, Authority) is None or roles.get(au.id) != au.role:
                bad(f"{step.id}: authority {au.id} with role {au.role} is not HANDLED_BY of this step")
        for tl in step.timelines:
            if s.get(tl, Timeline) is None or tl not in targets[RelType.HAS_TIMELINE]:
                bad(f"{step.id}: timeline {tl} is not HAS_TIMELINE of this step")
    le_targets = {rel: {r.to for r in le.relations_of(rel)} for rel in (RelType.HAS_RIGHT, RelType.HAS_DUTY)}
    for right in g.expected.rights:
        if right not in le_targets[RelType.HAS_RIGHT]:
            bad(f"right {right} is not HAS_RIGHT of {le.id}")
    for duty in g.expected.duties:
        if duty not in le_targets[RelType.HAS_DUTY]:
            bad(f"duty {duty} is not HAS_DUTY of {le.id}")
    return out
