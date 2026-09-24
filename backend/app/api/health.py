"""Liveness and readiness endpoints (API_SPECIFICATION §8: ``GET /healthz``, ``GET /readyz``).

* ``/healthz``: the process is running. It never touches dependencies.
* ``/readyz``: every registered readiness check passes. Later tasks register checks for the database
  (W02-01), the active knowledge release (W05-01) and the retrieval index (W05-05). Responses carry
  check names and pass/fail only, with no internal details (SECURITY_SPECIFICATION §14).
"""

from __future__ import annotations

from collections.abc import Callable
from typing import Literal

from fastapi import APIRouter, Request, Response, status
from pydantic import BaseModel

ReadinessCheck = Callable[[], bool]

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    status: Literal["ok"]


class ReadinessResponse(BaseModel):
    status: Literal["ready", "not_ready"]
    checks: dict[str, bool]


def _checks(request: Request) -> dict[str, ReadinessCheck]:
    checks: dict[str, ReadinessCheck] = request.app.state.readiness_checks
    return checks


@router.get("/healthz", response_model=HealthResponse)
def healthz() -> HealthResponse:
    return HealthResponse(status="ok")


@router.get("/readyz", response_model=ReadinessResponse)
def readyz(request: Request, response: Response) -> ReadinessResponse:
    results: dict[str, bool] = {}
    for name, check in _checks(request).items():
        try:
            results[name] = bool(check())
        except Exception:  # a failing dependency must never crash the probe
            results[name] = False
    ready = all(results.values())
    if not ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return ReadinessResponse(status="ready" if ready else "not_ready", checks=results)
