# Evidence: ML pipeline with outbound network blocked (24 Sep 2026)

This folder supports [../../PRE_IMPLEMENTATION_BASELINE.md](../../PRE_IMPLEMENTATION_BASELINE.md) §12A.3.

`offline_check.py` is a **disposable** test script, not product code. It runs the sprint prototypes in `ml/` while blocking outbound network in two ways:
- a Python audit hook that raises on any non-loopback DNS lookup or connection;
- HTTP(S) proxy variables pointed at a dead local port.

| File | Content |
|---|---|
| `offline-default.json` | Mode A: models referenced by Hugging Face name, no offline flags. Loads took 263–423 s; llama.cpp `from_pretrained` failed. |
| `default-mode-hub-requests.txt` | The 180 `HEAD` requests to `huggingface.co` made in mode A, grouped by URL (all refused) |
| `offline-hfoffline.json` | Mode B: by name with `HF_HUB_OFFLINE=1`. Everything worked except llama.cpp `from_pretrained`. |
| `offline-localpaths.json` | Mode C: explicit local paths plus offline flags. All six tasks worked, with zero outbound attempts. |

Mode A's JSON records the classifier task as failed. That was an attribute-name bug in the test script, raised after classification had already completed; modes B and C were re-run with the fix.

**Not covered:** native (non-Python) networking and a container-level egress block, because Docker was not running.

To re-run, from the project root:

```bash
.venv/Scripts/python docs/evidence/local-only-runtime/offline_check.py localpaths
```

The script writes its JSON next to itself.
