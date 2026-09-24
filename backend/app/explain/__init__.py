"""Explanation layer (FR11-FR13; DEC-035-DEC-037).

Reviewed plain summary + verbatim cited excerpts are always available and shown first. The output
validator runs on every explanation, with safe fallback. The optional local LLM client talks only to the
internal llama.cpp container, behind a flag that is off by default. Never the only explanation path.
First code: W06-04.
"""
