"""Confidence policy that turns classifier probabilities into a user-facing decision.

accept        -> propose the top life event (the UI still asks the citizen to confirm it)
clarify       -> show the closest supported options / ask the citizen to rephrase
out_of_scope  -> tell the citizen the situation is outside current coverage
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np


@dataclass
class Thresholds:
    accept: float = 0.55      # minimum top-1 probability to propose a life event
    margin: float = 0.15      # minimum gap between top-1 and top-2
    oos: float = 0.50         # minimum probability to declare out-of-scope outright


@dataclass
class Decision:
    action: str                       # accept | clarify | out_of_scope
    label: str | None                 # proposed life event when action == accept
    confidence: float
    options: list[tuple[str, float]] = field(default_factory=list)  # ranked alternatives


def decide(proba: np.ndarray, classes: list[str], th: Thresholds, k: int = 3) -> Decision:
    order = np.argsort(-proba)
    top, second = order[0], order[1]
    p_top = float(proba[top])
    options = [(classes[i], float(proba[i])) for i in order if classes[i] != "out_of_scope"][:k]
    if classes[top] == "out_of_scope":
        if p_top >= th.oos:
            return Decision("out_of_scope", None, p_top, options)
        return Decision("clarify", None, p_top, options)
    if p_top >= th.accept and p_top - float(proba[second]) >= th.margin:
        return Decision("accept", classes[top], p_top, options)
    return Decision("clarify", None, p_top, options)


def policy_outcomes(probas: np.ndarray, classes: list[str], gold: list[str], th: Thresholds) -> dict:
    """Safety-oriented outcome counts for a labelled set."""
    c = {"correct_accept": 0, "wrong_accept": 0, "clarify": 0, "correct_oos": 0,
         "wrong_oos": 0, "oos_accepted_as_supported": 0, "n_supported": 0, "n_oos": 0}
    for p, g in zip(probas, gold):
        d = decide(p, classes, th)
        if g == "out_of_scope":
            c["n_oos"] += 1
            if d.action == "out_of_scope":
                c["correct_oos"] += 1
            elif d.action == "accept":
                c["oos_accepted_as_supported"] += 1
            else:
                c["clarify"] += 1
        else:
            c["n_supported"] += 1
            if d.action == "accept":
                c["correct_accept" if d.label == g else "wrong_accept"] += 1
            elif d.action == "out_of_scope":
                c["wrong_oos"] += 1
            else:
                c["clarify"] += 1
    n = len(gold)
    c["unsafe_rate"] = (c["wrong_accept"] + c["oos_accepted_as_supported"]) / n
    c["clarify_rate"] = c["clarify"] / n
    c["resolved_correctly_rate"] = (c["correct_accept"] + c["correct_oos"]) / n
    return c
