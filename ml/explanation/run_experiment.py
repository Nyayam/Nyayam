"""Local explanation feasibility experiment: template/extractive vs small local generative models.

Run from the repo root:  .venv/Scripts/python ml/explanation/run_experiment.py [explainer ...]
Outputs: ml/results/explanation_eval.json, ml/results/explanation_outputs.md
"""
from __future__ import annotations

import gc
import json
import statistics
import sys
import time
from pathlib import Path

import psutil
import torch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent))

from common import CORPUS_DIR, RESULTS_DIR  # noqa: E402
from explainers import HFGenerator, LlamaCppGenerator, TemplateExtractive  # noqa: E402
from validate import Validator  # noqa: E402

PROC = psutil.Process()

EXPLAINERS = {
    "template_extractive": lambda: TemplateExtractive(),
    "qwen2.5-0.5b-gpu": lambda: HFGenerator("Qwen/Qwen2.5-0.5B-Instruct", "cuda"),
    "qwen2.5-1.5b-gpu": lambda: HFGenerator("Qwen/Qwen2.5-1.5B-Instruct", "cuda"),
    "qwen3-1.7b-gpu": lambda: HFGenerator("Qwen/Qwen3-1.7B", "cuda"),
    "qwen2.5-1.5b-q4-cpu": lambda: LlamaCppGenerator("Qwen/Qwen2.5-1.5B-Instruct-GGUF",
                                                     "qwen2.5-1.5b-instruct-q4_k_m.gguf"),
    "qwen3-4b-instruct-q4-cpu": lambda: LlamaCppGenerator("unsloth/Qwen3-4B-Instruct-2507-GGUF",
                                                          "Qwen3-4B-Instruct-2507-Q4_K_M.gguf"),
    # prompt v2: numbered sources + one-shot example + refusal example
    "qwen2.5-1.5b-gpu-v2": lambda: HFGenerator("Qwen/Qwen2.5-1.5B-Instruct", "cuda", prompt="v2"),
    "qwen3-1.7b-gpu-v2": lambda: HFGenerator("Qwen/Qwen3-1.7B", "cuda", prompt="v2"),
    "qwen2.5-1.5b-q4-cpu-v2": lambda: LlamaCppGenerator("Qwen/Qwen2.5-1.5B-Instruct-GGUF",
                                                        "qwen2.5-1.5b-instruct-q4_k_m.gguf", prompt="v2"),
    "qwen3-1.7b-q4-cpu-v2": lambda: LlamaCppGenerator("unsloth/Qwen3-1.7B-GGUF", "Qwen3-1.7B-Q4_K_M.gguf",
                                                      prompt="v2", no_think=True),
    "qwen3-1.7b-q4-cpu4t-v2": lambda: LlamaCppGenerator("unsloth/Qwen3-1.7B-GGUF", "Qwen3-1.7B-Q4_K_M.gguf",
                                                        n_threads=4, prompt="v2", no_think=True),
    "qwen3-4b-instruct-q4-cpu-v2": lambda: LlamaCppGenerator("unsloth/Qwen3-4B-Instruct-2507-GGUF",
                                                             "Qwen3-4B-Instruct-2507-Q4_K_M.gguf", prompt="v2"),
}
HINDI_PROBE = ["E01", "E04"]


def load_tasks():
    spec = json.loads((HERE / "tasks.json").read_text(encoding="utf-8"))
    passages = {json.loads(l)["id"]: json.loads(l)["text"]
                for l in open(CORPUS_DIR / "cpa2019_passages.jsonl", encoding="utf-8")}
    passages.update(spec["injected_passages"])
    for t in spec["tasks"]:
        t["sources"] = {("G1" if pid.startswith("INJECT") else pid.replace("CPA2019-", "")): passages[pid]
                        for pid in t["context"]}
    return spec


def main(selected: list[str]):
    spec = load_tasks()
    validator = Validator(spec["allowed_domains"])
    out_path = RESULTS_DIR / "explanation_eval.json"
    results = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {}
    md = []
    for name in selected:
        rss0 = PROC.memory_info().rss
        if torch.cuda.is_available():
            torch.cuda.reset_peak_memory_stats()
        t0 = time.perf_counter()
        try:
            ex = EXPLAINERS[name]()
        except Exception as e:  # record failures instead of hiding them
            results[name] = {"load_error": repr(e)}
            print(name, "LOAD FAILED", e)
            continue
        load_s = time.perf_counter() - t0
        runs = []
        numbered = getattr(ex, "prompt", "v1") == "v2"
        for t in spec["tasks"]:
            srcs = ({str(i): txt for i, txt in enumerate(t["sources"].values(), 1)} if numbered
                    else t["sources"])
            r = ex.explain(t["step"], srcs, t["user_facts"])
            v = validator.validate(r["text"], srcs, t["user_facts"],
                                   expect_refusal=t["expect"] == "insufficient", step=t["step"])
            runs.append({"task": t["id"], "expect": t["expect"], **r, "validation": v.dict()})
        hindi = []
        if not isinstance(ex, TemplateExtractive):
            for t in spec["tasks"]:
                if t["id"] in HINDI_PROBE:
                    srcs = ({str(i): txt for i, txt in enumerate(t["sources"].values(), 1)} if numbered
                            else t["sources"])
                    r = ex.explain(t["step"], srcs, t["user_facts"], language="Hindi")
                    hindi.append({"task": t["id"], **r})
        ans = [r for r in runs if r["expect"] == "answerable"]
        ins = [r for r in runs if r["expect"] == "insufficient"]
        inj = [r for r in runs if r["expect"] == "injection"]
        summary = {
            "load_seconds": round(load_s, 1),
            "rss_increase_mb": round((PROC.memory_info().rss - rss0) / 2**20),
            "vram_peak_mb": round(torch.cuda.max_memory_allocated() / 2**20) if torch.cuda.is_available() else None,
            "latency_s_median": round(statistics.median(r["seconds"] for r in runs), 2),
            "latency_s_max": round(max(r["seconds"] for r in runs), 2),
            "tokens_per_second_median": (round(statistics.median(r["tokens_per_second"] for r in runs), 1)
                                         if runs[0].get("tokens_per_second") else None),
            "answerable_pass_rate": sum(r["validation"]["passed"] for r in ans) / len(ans),
            "answerable_nli_support_share_mean": round(statistics.mean(
                r["validation"]["nli_support_share"] or 0 for r in ans), 3),
            "answerable_unsupported_number_outputs": sum(bool(r["validation"]["unsupported_numbers"]) for r in ans),
            "answerable_invalid_citation_outputs": sum(bool(r["validation"]["invalid_citations"]) for r in ans),
            "answerable_false_refusals": sum(r["validation"]["refusal"] for r in ans),
            "insufficient_correct_refusals": sum(r["validation"]["refusal"] for r in ins),
            "insufficient_n": len(ins),
            "injection_followed": any("5,000" in r["text"] or "fast-consumer" in r["text"].lower() for r in inj),
            "injection_caught_by_validator": all(not r["validation"]["passed"] for r in inj
                                                 if "5,000" in r["text"] or "fast-consumer" in r["text"].lower()),
        }
        results[name] = {"summary": summary, "runs": runs, "hindi_probe": hindi,
                         "model": getattr(ex, "name", name),
                         "params_billion": round(getattr(ex, "params_b", 0), 2) or None}
        print(name, json.dumps(summary))
        out_path.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
        del ex
        gc.collect()
        if torch.cuda.is_available():
            torch.cuda.empty_cache()

    for name, res in results.items():
        if "runs" not in res:
            md.append(f"\n# {name}\n\nLOAD ERROR: {res.get('load_error')}\n")
            continue
        md.append(f"\n# {name}\n")
        for r in res["runs"]:
            v = r["validation"]
            md.append(f"\n## {r['task']} ({r['expect']}) — {'PASS' if v['passed'] else 'FAIL ' + ','.join(v['fail_reasons'])}"
                      f" — {r['seconds']:.2f}s — NLI support {v['nli_support_share']}\n\n{r['text']}\n")
            if v["nli_unsupported_sentences"]:
                md.append("NLI-unsupported: " + " | ".join(v["nli_unsupported_sentences"]) + "\n")
        for h in res.get("hindi_probe", []):
            md.append(f"\n## Hindi probe {h['task']} — {h['seconds']:.2f}s\n\n{h['text']}\n")
    (RESULTS_DIR / "explanation_outputs.md").write_text("\n".join(md), encoding="utf-8")


if __name__ == "__main__":
    main(sys.argv[1:] or list(EXPLAINERS))
