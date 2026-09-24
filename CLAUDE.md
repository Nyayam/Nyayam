# Repository instructions for AI coding assistants

These rules apply to any AI assistant working in this repository.

## Commits and authorship

- **Never** add `Co-authored-by:` (or `Co-Authored-By:`) trailers for Claude, Anthropic or any AI assistant to commit messages.
- **Never** add Claude/Anthropic development credits to commit messages, pull-request descriptions or tags. This includes lines such as "Generated with …" or "Assisted by …".
- **Never** add Claude/Anthropic development credits to project documentation or source files, unless a law or licence explicitly requires it.
- Use the repository's configured human Git identity (`git config user.name` / `user.email`) as author and committer.
- **Do not change** `git config user.name` or `user.email` automatically.

## Attribution that must be preserved

This rule is about development credits only. Keep all legitimate attribution:
- open-source licences, copyright and third-party notices;
- dependency and model licences, and model provenance (`ml/MODEL_REGISTRY.md`, `ml/model_manifest.json`);
- government and legal source citations and provenance (`content/sources/`).

References that **prohibit** hosted AI services are part of the local-only runtime rule and must stay. Examples: `anthropic` in `backend/pyproject.toml` import contracts, `backend/tests/test_dependency_policy.py` and `frontend/policy/repo-policy.test.js`, and "Claude" in the list of forbidden hosted APIs in `docs/PRE_IMPLEMENTATION_BASELINE.md`.

## Project rules

- Start from [README.md](README.md) and [docs/DECISIONS.md](docs/DECISIONS.md), in particular constraints C1–C8: deterministic legal routing, reviewed knowledge only, local-only runtime, no TypeScript, strict CSP.
- The roadmap is [docs/KANOONSETU_MASTER_EXECUTION_PLAN.md](docs/KANOONSETU_MASTER_EXECUTION_PLAN.md).
