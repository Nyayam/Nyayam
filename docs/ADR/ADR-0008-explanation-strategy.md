# ADR-0008: Reviewed plain-language text is the explanation baseline; a small local LLM is an optional, validated, off-by-default enhancement

- **Status:** Accepted — 24 September 2026 (team/mentor approval recorded in [DECISIONS.md](../DECISIONS.md))
- **Date:** 2026-09-24
- **Evidence:** `ml/results/explanation_summary.md`, `explanation_revalidated.json`, `grounding_manual_review.md`; [FEASIBILITY_REPORT.md](../FEASIBILITY_REPORT.md) §3.3

## Context

FR11: "explain this step" in plain language based only on retrieved published sources, with citations; FR13: fallback when context is insufficient or validation fails. The report proposes a small local generative model constrained to retrieved context, with a template/extractive explainer as an always-available fallback (§16.3), and asks not to assume a large model is necessary.

## Options considered (measured on 10 answerable, 3 insufficient-context and 1 prompt-injection task over real Consumer Protection Act text)

| Option | Validator pass (answerable) | Clean refusals | Injection | Manual grounding (single rater) | Latency (median) | Memory |
|---|---|---|---|---|---|---|
| A. Template/extractive (verbatim sentences, rule-simplified) | 9/10 | 0/3 (no notion of "not answered") | not followed | faithful by construction, but **not plain language**; rule-based simplification mangled clauses | 0.06 s | shares encoder |
| B. Qwen2.5-0.5B / 1.5B, prompt v1 | 0/10 | 0–2/3 | followed | invented "7 days", fake URLs, "Amazon or Flipkart" | 1–4 s GPU | 1–3 GB VRAM |
| C. Qwen3-1.7B, prompt v1 | 7/10 | 1/3 | followed | reversed who the order is against; invented refund right | 5 s GPU | 3.5 GB VRAM |
| **D. Qwen3-1.7B Q4, llama.cpp CPU, prompt v2** | **10/10** | **3/3** | **not followed** | 19/23 supported, 1 partial, **1 unsupported**, 2 non-informative | **2.2 s (8 threads), 2.6 s (4 threads)** | **≈ 2.7 GB RAM** |
| E. Qwen3-4B-Instruct Q4, CPU, prompt v2 | 10/10 | 3/3 | **followed** (blocked by URL rule) | 27/30 supported, 2 partial, **1 unsupported** | 6.6 s | ≈ 4.9 GB RAM |
| F. Reviewed `plain_summary` authored by the content team (+ verbatim excerpts) | n/a — human-reviewed | n/a | n/a | faithful to the extent the two-person review is | ~0 | none |

Key observations:
- **Prompt design mattered more than model size**: the same 4B model went from 2/10 to 10/10 validator passes when switching to a prompt with numbered sources and one worked example.
- **Every generative configuration produced at least one substantive error that no automated check caught** (e.g., both D and E attributed s. 86(d)'s condition about the *manufacturer* to the *shop*).
- The deterministic validator (tested 11/11 on known-bad outputs) reliably blocks fabricated numbers, section references, URLs, invalid citations and non-clean refusals; it cannot detect wrong-party or misleading-omission errors. The NLI checker marked verbatim quotations as unsupported and cannot be a gate.
- **Hindi generation failed** (1.7B: incoherent; 4B: answered in English).

## Decision

1. **P0 — reviewed explanation (Option F + verbatim excerpts):** every step's explanation shows its **reviewed plain-language summary** and up to three **verbatim** (not rewritten) excerpts of the step's cited passages, each with a citation and last-reviewed date. Deterministic, always available, sub-second. The journey and checklist never depend on anything else.
2. **P1 — optional LLM paraphrase (Option D)**: Qwen3-1.7B Q4_K_M via `llama-server`, prompt v2, temperature 0, behind a feature flag, **off by default**. When enabled, its text appears *below* the reviewed summary, labelled as computer-generated, and only if it passes the validator; otherwise the citizen sees the P0 explanation.
3. **Enablement gate for (2)** in any citizen-facing build (demo included): a two-rater, sentence-level grounding evaluation on ≥ 50 explanations for the slice with ≥ 95% supported sentences, **zero** wrong-party / reversed-meaning errors, and a κ report. Today's evidence (1 unsupported + 1 partial in 23 sentences, one rater) **does not meet this gate**.
4. **Alternative use of the LLM that the team should consider (needs mentor agreement)**: use the same local model **at authoring time** to draft `plain_summary` text from the cited passage for editors, which then goes through the normal two-person review. The model's readability benefit is kept, and a human checks every sentence before any citizen sees it.
5. **No generative Hindi.** Hindi (P2) comes from human-translated reviewed summaries.

## Reason

The report's core promise is that the citizen can trust what is shown. Measured error behaviour of small local models (rare but real semantic errors that validators miss) is incompatible with making generated text the primary explanation. The template approach alone is faithful but not readable; the reviewed plain summary provides readability with human accountability. The LLM remains part of the architecture — local, isolated, validated — but in the role the evidence supports.

## Trade-offs

- More authoring work for the content team (every step needs a reviewed plain summary — which the knowledge model already requires).
- "AI explains the step" (report §9, stage Explain) becomes "AI-assisted, human-reviewed explanation" by default. **This is a visible change in emphasis from the report and must be approved by the team and mentor** (FEASIBILITY_REPORT §9).
- If the mentor requires live generative explanation in the demo, option D is technically ready on CPU (≈ 2.5 s); the gate in (3) still applies.

## Consequences

- `explain/` module has two implementations behind one interface; API field `method: template | llm`.
- An explainer container (ADR-0009) is built in P1 but disabled by default.
- Backlog: E5-8 (reviewed explainer, P0), E5-9 (validator, P0), E5-11/E5-12 (LLM container and two-rater evaluation, P1), new task for authoring-assist drafts (P1, if approved).
