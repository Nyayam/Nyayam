# syntax=docker/dockerfile:1
# KanoonSetu API image (W02-01). Base images are pinned by digest (ADR-0012). Dependencies come from
# uv.lock only (--frozen); nothing is downloaded when the container starts (baseline §12A, L3/L8).

FROM ghcr.io/astral-sh/uv:0.12.13@sha256:b485bd65cc2cf1c9a93b3554012c9c3778cf7b1b5fd3d3096ce9e1226c97e1e6 AS uv

FROM python:3.12-slim-bookworm@sha256:392307d22300de8b5986851a12d9176dfc0fc073e65bf6523ebd7dcbeb23564e AS build
COPY --from=uv /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1     UV_LINK_MODE=copy     UV_PYTHON_DOWNLOADS=never     UV_PROJECT_ENVIRONMENT=/opt/venv
WORKDIR /src
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY app ./app
RUN uv sync --frozen --no-dev --no-editable

FROM python:3.12-slim-bookworm@sha256:392307d22300de8b5986851a12d9176dfc0fc073e65bf6523ebd7dcbeb23564e AS runtime
RUN useradd --system --uid 10001 --no-create-home --shell /usr/sbin/nologin kanoon
COPY --from=build /opt/venv /opt/venv
WORKDIR /srv/api
# Migrations run from this image as a one-shot job (compose service "migrate"), never at API start-up.
COPY alembic.ini ./
COPY migrations ./migrations
# Local-only runtime (C3, DEC-031): libraries must never contact a model hub.
ENV PATH=/opt/venv/bin:$PATH     PYTHONDONTWRITEBYTECODE=1     PYTHONUNBUFFERED=1     HF_HUB_OFFLINE=1     TRANSFORMERS_OFFLINE=1     HF_HUB_DISABLE_TELEMETRY=1     KS_ENVIRONMENT=production
USER kanoon
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=5   CMD ["python", "-c", "import sys, urllib.request; sys.exit(urllib.request.urlopen('http://127.0.0.1:8000/healthz', timeout=2).status != 200)"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-server-header"]
