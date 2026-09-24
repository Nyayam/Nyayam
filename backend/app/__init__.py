"""KanoonSetu API: FastAPI modular monolith.

Module boundaries (docs/TECHNICAL_SPECIFICATION.md §5; docs/DECISIONS.md):

    api/        HTTP layer: routers, request/response models, error handling
    clarify/    life-event confirmation and clarifying questions
    journey/    DETERMINISTIC journey engine (pure functions over the active release; no ML - C1)
    knowledge/  knowledge objects, sources, lifecycle, releases, two-person rule
    classify/   local situation classifier (verified local model files only - C3)
    retrieval/  local embeddings + pgvector, graph-restricted, published content only
    explain/    reviewed explanation, validator, fallback; optional local LLM client
    auth/       staff authentication and sessions
    audit/      append-only, hash-chained audit log
    privacy/    PII scrubbing and log hygiene

The boundaries are enforced by import-linter contracts in pyproject.toml.
"""

__version__ = "0.1.0"
