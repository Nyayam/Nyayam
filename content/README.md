# content/ — legal knowledge (critical path)

Owner: WS4 (Vishal Baniwal); every member reviews at least one life event (two-person rule, DEC-020; review #2, DEC-021).

| Path | Contents | Status |
|---|---|---|
| `sources/SOURCE_REGISTER.md` | Official source register for slice 1 (consumer refund) | Started in W01-08; entries PENDING legal verification |
| `sources/files/` | Byte-exact official source files (SHA-256 in the register) | 9 files |
| `<life_event>/*.yaml` | Knowledge drafts validated by `ks validate` (ADR-0011) | **From W03-06.** No citizen-facing YAML exists before the validator (W02-05). |
| `FORMAT.md` | YAML draft format, `ks validate` usage, rules reported | W02-05 |
| `schema/*.schema.json` | Editor JSON Schemas generated from the Pydantic models (`ks schema`) | W02-05; CI checks they are current |
| `sources/passages/*.yaml` | Verbatim passages per source version (CITES targets, rule G5) | From W03 (chunking E1-11) |

Rules:
- Official sources only.
- The server never fetches sources.
- Every legal statement cites a registered passage.
- Open facts carry `verify:` and cannot be approved.
- The reviewer is never the author.
- Only the active, published release reaches citizens.
