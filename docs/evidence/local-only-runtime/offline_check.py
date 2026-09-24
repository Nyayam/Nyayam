"""DISPOSABLE: run the sprint's local ML pipeline with outbound network blocked in-process.

usage: python offline_check.py default|hfoffline|localpaths
  default    - no offline env vars; models referenced by Hugging Face name (as the sprint prototypes do)
  hfoffline  - HF_HUB_OFFLINE=1 / TRANSFORMERS_OFFLINE=1; models still referenced by name
  localpaths - offline env + models loaded from explicit local paths (Llama(model_path=...))

Blocking: a sys.addaudithook() hook raises on every socket.getaddrinfo/connect to a non-loopback host, and
HTTP(S)_PROXY points to a dead local port. This covers Python-level networking only (see report limitations).
"""
import json, os, sys, time, traceback
from pathlib import Path

MODE = sys.argv[1]
if MODE in ("hfoffline", "localpaths"):
    os.environ["HF_HUB_OFFLINE"] = "1"; os.environ["TRANSFORMERS_OFFLINE"] = "1"
os.environ["HTTP_PROXY"] = os.environ["HTTPS_PROXY"] = "http://127.0.0.1:9"
os.environ["NO_PROXY"] = "127.0.0.1,localhost"

ATTEMPTS = []
LOCAL = {"127.0.0.1", "::1", "localhost", "0.0.0.0", None, ""}
def hook(event, args):
    if event in ("socket.getaddrinfo", "socket.connect"):
        host = args[0] if event == "socket.getaddrinfo" else (args[1][0] if isinstance(args[1], tuple) else str(args[1]))
        host = host.decode() if isinstance(host, bytes) else host
        if host not in LOCAL:
            ATTEMPTS.append({"event": event, "host": host, "task": CURRENT[0]})
            raise PermissionError(f"outbound network blocked: {host}")
CURRENT = ["import"]
sys.addaudithook(hook)

ROOT = Path(r"C:\Users\Swastik Singh\Desktop\Capstone\ml")
for p in (ROOT, ROOT / "inference", ROOT / "training", ROOT / "explanation"):
    sys.path.insert(0, str(p))

def local(repo, filename=None):
    from huggingface_hub import snapshot_download, hf_hub_download
    return (hf_hub_download(repo, filename, local_files_only=True) if filename
            else snapshot_download(repo, local_files_only=True))

E5 = "intfloat/multilingual-e5-small"
GGUF = ("unsloth/Qwen3-1.7B-GGUF", "Qwen3-1.7B-Q4_K_M.gguf")
NLI = "cross-encoder/nli-deberta-v3-base"
results = {"mode": MODE, "tasks": {}}
state = {}

def task(name):
    def wrap(fn):
        CURRENT[0] = name; t0 = time.perf_counter(); before = len(ATTEMPTS)
        try:
            out = fn(); status = "ok"
        except Exception as e:
            out = f"{type(e).__name__}: {str(e)[:220]}"; status = "FAILED"
        results["tasks"][name] = {"status": status, "seconds": round(time.perf_counter() - t0, 2),
                                  "blocked_attempts": sorted({a["host"] for a in ATTEMPTS[before:]}),
                                  "n_attempts": len(ATTEMPTS) - before, "result": out}
        return fn
    return wrap

@task("1_classifier")
def _():
    from classifier import SituationClassifier
    clf = SituationClassifier()
    if MODE == "localpaths": clf.model.model_name = local(E5)
    qs = ["The seller refuses to refund my broken mixer", "makaan malik deposit nahi lauta raha", "how do I get a divorce"]
    return [f"{q} -> {d.action}:{d.label or d.options[0][0]}" for q in qs for d in [clf.classify(q)]]

@task("2_retrieval")
def _():
    from sentence_transformers import SentenceTransformer
    m = SentenceTransformer(local(E5) if MODE == "localpaths" else E5, device="cpu")
    ps = [json.loads(l) for l in open(ROOT / "corpus" / "cpa2019_passages.jsonl", encoding="utf-8")]
    P = m.encode(["passage: " + p["text"] for p in ps], normalize_embeddings=True, batch_size=32)
    q = m.encode(["query: how long do I have to file a consumer complaint"], normalize_embeddings=True)[0]
    top = (P @ q).argsort()[::-1][:3]
    state["passages"] = {p["id"]: p["text"] for p in ps}
    return [ps[i]["id"] for i in top]

@task("3_template_explanation")
def _():
    from explainers import TemplateExtractive
    ex = TemplateExtractive(encoder_name=local(E5) if MODE == "localpaths" else E5)
    src = {"S69": state["passages"]["CPA2019-S69"]}
    state["src"] = src
    r = ex.explain("Check the time limit for filing your complaint", src)
    state["template_text"] = r["text"] if isinstance(r, dict) else str(r)
    return state["template_text"][:160]

@task("4_validator_rules")
def _():
    from validate import Validator
    v = Validator(["consumerhelpline.gov.in", "edaakhil.nic.in"], nli_model=None)
    bad = "You must file within 30 days [S69]. Visit www.example.com for help [S69]."
    good = v.validate(state["template_text"], state["src"]); badr = v.validate(bad, state["src"])
    return {"template_passes": good.passed if hasattr(good, "passed") else str(good)[:80],
            "planted_bad_output_passes": badr.passed if hasattr(badr, "passed") else str(badr)[:80]}

@task("5_nli_advisory_model")
def _():
    from sentence_transformers import CrossEncoder
    ce = CrossEncoder(local(NLI) if MODE == "localpaths" else NLI, device="cpu")
    return str(ce.predict([("The complaint must be filed within two years.", "There is a two year limit.")])[0])[:60]

@task("6_llamacpp_explanation")
def _():
    from llama_cpp import Llama
    from explainers import messages
    llm = (Llama(model_path=local(*GGUF), n_ctx=4096, n_threads=4, n_gpu_layers=0, verbose=False) if MODE == "localpaths"
           else Llama.from_pretrained(repo_id=GGUF[0], filename=GGUF[1], n_ctx=4096, n_threads=4, n_gpu_layers=0, verbose=False))
    msgs = messages("v2", "Check the time limit for filing your complaint", {"1": state["passages"]["CPA2019-S69"]}, "", "English")
    msgs[-1]["content"] += " /no_think"
    r = llm.create_chat_completion(messages=msgs, max_tokens=160, temperature=0.0)
    import re
    return re.sub(r"<think>.*?</think>", "", r["choices"][0]["message"]["content"], flags=re.S).strip()[:200]

results["all_attempts"] = sorted({a["host"] for a in ATTEMPTS})
out = Path(__file__).with_name(f"offline-{MODE}.json")
out.write_text(json.dumps(results, indent=1, ensure_ascii=False), encoding="utf-8")
print(json.dumps({k: (v["status"], v["seconds"], v["blocked_attempts"]) for k, v in results["tasks"].items()}, indent=1))
