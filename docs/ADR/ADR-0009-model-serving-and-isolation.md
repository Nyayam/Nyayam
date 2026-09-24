# ADR-0009: In-process classifier and retrieval; generative model in a separate, network-isolated container

- **Status:** Accepted — 24 September 2026 (team/mentor approval recorded in [DECISIONS.md](../DECISIONS.md))
- **Date:** 2026-09-24

## Context

Three model types with very different resource profiles (measured in this sprint on the dev laptop, CPU limited to 4 threads unless noted):

| Component | Model | Resident memory | Latency |
|---|---|---|---|
| Classifier | multilingual-e5-small + LR (118M params) | ≈ 0.8 GB RSS increase for the encoder (shared with retrieval) | ≈ 17 ms median, 33 ms p95 per query |
| Retrieval embeddings | e5-small (same model) or bge-m3 (568M) | ≈ 0.8 GB / ≈ 2.8 GB peak | ≈ 8 ms / ≈ 48 ms per query |
| Generative explainer (optional) | Qwen3-1.7B Q4_K_M GGUF via llama.cpp (Qwen3-4B Q4 as alternative) | ≈ 2.7 GB (1.7B) / ≈ 4.9 GB (4B) RSS | median 2.6 s, max 6.2 s (1.7B, 4 threads); median 6.6 s (4B, 8 threads) — see [FEASIBILITY_REPORT.md](../FEASIBILITY_REPORT.md) |

The generative model is the only component whose latency is measured in seconds and whose failure must not affect the journey (report NFR Reliability: "core journey features continue to work if the explanation model is unavailable").

## Options considered

1. Everything in the API process.
2. Every model in its own service (classifier service, embedding service, LLM service).
3. **Classifier + embeddings in the API process; LLM in a separate container** with an internal HTTP API (llama.cpp's `llama-server`, OpenAI-compatible endpoint on the internal network).
4. Ollama as the LLM runtime.

## Decision

**Option 3.** The API loads the classifier and embedding model once at start-up (shared, since the same e5 model serves both roles if e5-small is chosen). The optional explainer runs as `llama-server` in its own container on an internal Docker network with **no internet egress**, a memory limit, a bounded queue and a request timeout. The API talks to it through a small adapter; if it is disabled, down, slow or overloaded, the API returns the template explanation or the fallback.

`llama-server` is preferred over Ollama because it serves a pinned GGUF file directly with no model-pull mechanism at runtime (Ollama is acceptable for local experimentation).

## Reason

Isolation gives graceful degradation for free (stop the container → fallback path), prevents a long generation from blocking API workers, lets the LLM be switched off in the demo if hardware is weak, and keeps the most attack-exposed component (it processes retrieved text) away from the database network.

## Trade-offs

- One more container. Acceptable: it is optional and off by default until approved.
- The OpenAI-compatible wire format is used **only on the internal network** to a local process; no third-party API is involved.

## Consequences

- API image includes PyTorch CPU wheels (~1 GB image). Mitigation considered for later: export e5-small to ONNX Runtime to drop PyTorch from the API image (P2).
- The explainer image bakes in (or mounts read-only) a checksum-verified GGUF file listed in `ml/MODEL_REGISTRY.md`.

## Revision — 24 September 2026 (approved implementation baseline)

The decision stands. Two rules are made explicit after the local-only runtime test ([PRE_IMPLEMENTATION_BASELINE.md](../PRE_IMPLEMENTATION_BASELINE.md) §12A):

1. **In-process encoders (classifier and embeddings) also load from explicit local paths**, verified by SHA-256 at start-up, with `HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1` and `HF_HUB_DISABLE_TELEMETRY=1`. They are never loaded by Hugging Face Hub ID: in the test that caused 180 Hub requests and multi-minute stalls when offline.
2. **The explainer starts with `llama-server -m <local GGUF>`**, never `Llama.from_pretrained`, which fails offline even with the offline flag.

Egress is blocked for **every** runtime container, not only the explainer (DEC-051). See [DECISIONS.md](../DECISIONS.md) DEC-031, DEC-036 and DEC-051.
