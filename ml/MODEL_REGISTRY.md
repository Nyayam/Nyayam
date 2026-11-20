# Model registry

Every model or trained artifact used by Nyayam must be listed here, with its exact revision, SHA-256, local path and licence, **before** it is used. Updated for W01-10 on 24 Sep 2026. The machine-readable twin is [`model_manifest.json`](model_manifest.json): per-file SHA-256 values, read by the model path resolver `backend/app/model_registry.py` (W03-07), which verifies every file before use.

## Rules (DEC-031, constraint C3)

1. **Runtime loads only from the local path** in this registry:
   - development: repo-relative `models/…` (gitignored) or `ml/inference/artifacts/…`;
   - deployment: read-only `/models/…` inside the container.
2. **Every file is verified against its SHA-256 at start-up.** A missing or mismatched file fails fast; there is **no download fallback**.
3. The runtime sets `HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1` and `HF_HUB_DISABLE_TELEMETRY=1`.
4. "Source repo / revision" is **provenance for the build-time download only** (exception X3). It is never a runtime identifier. Hub IDs and `from_pretrained` are forbidden in runtime code; `Llama.from_pretrained` cannot run offline at all.
5. Weights must be `safetensors` or `GGUF`. Pickled weights from the internet (`pytorch_model.bin`) are forbidden. Team-produced joblib artifacts are allowed and are loaded only from the image.

## Product models and artifacts

| ID | Name | Purpose | Use / mandatory | Source (provenance) → revision | Local path (dev → container) | SHA-256 (main file) | Licence | Licence verification | Runtime compatibility |
|---|---|---|---|---|---|---|---|---|---|
| `ks-embed-e5-small` | multilingual-e5-small encoder | Classifier features + default retrieval embeddings | **Production, mandatory** | `intfloat/multilingual-e5-small` → `614241f622f53c4eeff9890bdc4f31cfecc418b3` (main) | `models/e5-small/` → `/models/e5-small/` | `model.safetensors`: `1a55775f53449dac10a2bcbc312469fac40b96d53198c407081a831f81c98477` (+8 config/tokenizer files in the manifest) | MIT | Declared in this revision's model-card metadata (`license: mit`); no separate LICENSE file in the revision | sentence-transformers (sprint: 6.1.0; transformers 5.17.0; torch 2.11.0), CPU, safetensors |
| `ks-classifier-head-e5-lr` | Logistic-regression head (team-trained) | Primary situation classifier | **Production, mandatory** | `ml/training/train_classifier.py` on dataset v1 (`ml/dataset/v1.sha256`) | `ml/inference/artifacts/emb_e5small_lr.joblib` → `/models/classifier/emb_e5small_lr.joblib` | `7b40bad04557cbd9c05b611f2b35ff27b7d02f01edb743529351614ab22dccdc` | Project-owned | n/a | scikit-learn **1.9.1**, joblib 1.6.0, numpy 2.5.3 (pickles are version-bound) |
| `ks-classifier-tfidf-wordchar-lr` | TF-IDF word+char LR (team-trained) | Classifier fallback, no encoder needed | **Production (fallback), mandatory** | as above | `ml/inference/artifacts/tfidf_wordchar_lr.joblib` → `/models/classifier/tfidf_wordchar_lr.joblib` | `35f67338e7b74bfd10ddf380f73a6e316b2a3b521b5332375fa2b360b7668d19` | Project-owned | n/a | scikit-learn **1.9.1**, joblib 1.6.0 |
| `ks-embed-bge-m3` | BGE-M3 encoder | Candidate retrieval embeddings; decided on the deployment VM (E5-6, W07-07) | **Evaluation-only**, optional; **BLOCKED for production** (see §issues) | `BAAI/bge-m3` → `5617a9f61b028005a4858fdac845db406aefb181` (main); safetensors only in `9a0624b896d81da7492a910ffa53731274b6cf3d` (`refs/pr/130`) | `models/bge-m3/` → `/models/bge-m3/` | `model.safetensors` (pr/130): `993b2248881724788dcab8c644a91dfd63584b6e5604ff2037cb5541e1e38e7e` | MIT | Declared in the main revision's model-card metadata | sentence-transformers (sprint 6.1.0), CPU |
| `ks-llm-qwen3-1.7b-q4km` | Qwen3-1.7B Q4_K_M GGUF (unsloth quantisation) | **Optional** paraphrase under the reviewed explanation; flag off by default (DEC-036) | **Optional (P1)**, not enabled | `unsloth/Qwen3-1.7B-GGUF` → `d7f544eead698dbd1f15126ef60b45a1e1933222`; base `Qwen/Qwen3-1.7B@70d244cc86ccca08cf5af4e1e306ecf908b1ad5e` | `models/qwen3-1.7b-q4km/Qwen3-1.7B-Q4_K_M.gguf` → `/models/qwen3-1.7b-q4km/…` | `b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897` (unchanged since the sprint) | Apache-2.0 (base model, sprint record) | **UNVERIFIED locally**: no model card or LICENSE cached for the GGUF or the base model | llama.cpp `llama-server -m <file>` (sprint: llama-cpp-python 0.3.35), CPU, GGUF; `Llama.from_pretrained` forbidden |

### Issues carried to Week 2+

| # | Issue | Consequence | Owner / when |
|---|---|---|---|
| MR-1 | **bge-m3 weights:** the official `main` revision provides only `pytorch_model.bin` (pickle, forbidden). A `model.safetensors` exists only in an unmerged pull-request revision (`refs/pr/130`), probably an automated conversion. The sprint's bge-m3 results may have used that PR file. | bge-m3 cannot be adopted for production as-is. The options for the E5-6 decision are: (a) verify that the PR safetensors tensors equal the main pickle weights, in an isolated build step, and record the result; (b) convert locally from `pytorch_model.bin` in an isolated, offline build container and pin the resulting hash; (c) stay with e5-small. | WS3 + WS5, before W07-07 |
| MR-2 | **Qwen GGUF licence unverified locally.** | The LLM stays off (it is anyway until Gate 6). Record the official licence text and model-card source before any enablement. | WS5, before W07-06 |
| MR-3 | **Classifier head stores the encoder's Hub name** inside the pickle. | The product loader must inject `ks-embed-e5-small`'s verified local path. Never let it resolve the name; the offline test showed name resolution makes Hub requests. | WS3, W03-07/W03-08 |
| MR-4 | **joblib pickles are scikit-learn-version-bound.** | Pin scikit-learn 1.9.1 in the ML/API environment, or retrain the artifacts under the pinned version (W09-03 retrains on dataset v2 anyway). | WS3, W03-08 |
| MR-5 | Model weights are not in the repository (gitignored). | The build (X3) downloads by the pinned revision and verifies every SHA-256 in `model_manifest.json` before baking the image. | WS5, W02/W03 |

**Status, 19 Nov 2026 (W03-07, W03-08):**
- **MR-3 handled.** `backend/app/classify/` loads the encoder only from the verified `models/e5-small/` path, with `local_files_only=True` and the offline variables forced. The Hub name stored in the pickled head is ignored. A test checks the path that is passed.
- **MR-4 handled.** `backend/pyproject.toml` pins scikit-learn 1.9.1, joblib 1.6.0 and numpy 2.5.3. Both artifacts load unchanged (same SHA-256), and reproduce the sprint's test-set metrics exactly.
- **MR-5 still open (WS5).** The image build does not yet install the `encoder` extra or provide `/models`.

## Evaluated in the feasibility sprint, not used in the product (evaluation-only record, unchanged)

| Model | Role tested | Revision | Licence | Why not proposed |
|---|---|---|---|---|
| `unsloth/Qwen3-4B-Instruct-2507-GGUF` → `Qwen3-4B-Instruct-2507-Q4_K_M.gguf` (2.4 GB) | Optional LLM explainer (alternative) | `a06e946bb6b655725eafa393f4a9745d460374c9`; file SHA-256 `3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597` | Apache-2.0 (base model) — verify | Slower (6.6 s), followed the injection (blocked by the URL rule); the 1.7B model is the approved option (DEC-036) |
| `sentence-transformers/all-MiniLM-L6-v2` | Retrieval | `1110a243fdf4706b3f48f1d95db1a4f5529b4d41` | Apache-2.0 | English-only, lower quality |
| `BAAI/bge-small-en-v1.5` | Retrieval | `5c38ec7c405ec4b44b94cc5a9bb96e735b38267a` | MIT | English-only |
| `BAAI/bge-base-en-v1.5` | Retrieval | `a5beb1e3e68b9ab74eb54cfd186867f64f240e1a` | MIT | English-only, no gain over small |
| `intfloat/multilingual-e5-base` | Retrieval | `d128750597153bb5987e10b1c3493a34e5a4502a` | MIT | 2.3× slower than small for a small gain |
| `sentence-transformers/paraphrase-multilingual-mpnet-base-v2` | Classifier features | `4328cf26390c98c5e3c738b4460a05b95f4911f5` | Apache-2.0 | Worse than e5-small |
| `BAAI/bge-reranker-v2-m3` | Reranking | `953dc6f6f85a1b2dbfca4c34a2796e7dde08d41e` | Apache-2.0 | See RETRIEVAL_EVALUATION (latency on CPU) |
| `cross-encoder/nli-deberta-v3-base` | Advisory grounding check | `6c749ce3425cd33b46d187e45b92bbf96ee12ec7` | Apache-2.0 | Unreliable as a gate on statutory text |
| `Qwen/Qwen2.5-0.5B-Instruct` | Explanation (GPU, FP16) | `7ae557604adf67be50417f59c2c2f167def9a775` | Apache-2.0 | Ignored citation rules; invented numbers/URLs |
| `Qwen/Qwen2.5-1.5B-Instruct` | Explanation (GPU, FP16) | `989aa7980e4cf806f80c7fef2b1adb7bc71aa306` | Apache-2.0 | Followed prompt injection; weaker refusals |
| `Qwen/Qwen2.5-1.5B-Instruct-GGUF` → `qwen2.5-1.5b-instruct-q4_k_m.gguf` | Explanation (CPU) | `91cad51170dc346986eccefdc2dd33a9da36ead9`; file SHA-256 `6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e` | Apache-2.0 | Followed prompt injection; 2/3 refusals |
| `Qwen/Qwen3-1.7B` | Explanation (GPU, FP16) | `70d244cc86ccca08cf5af4e1e306ecf908b1ad5e` | Apache-2.0 | Same model as the GGUF candidate; GPU not assumed in deployment |
| Team artifacts in `ml/inference/artifacts/`: `emb_mpnet_multi_lr.joblib` (`e903f52d49a89e84d2beff837af2830deb6520a7a44939c5e8abc49d126231bc`), `tfidf_word_lr.joblib` (`ae0cfc0214eaa0be61d272c031347433398a9a1c734acd0b31e30a6db7c466d6`), `tfidf_wordchar_svm.joblib` (`b71a27e5b23a4526a2bfcf95e15da207d7d079317a94440206c1c148e93e798c`), `keyword_rules.joblib` (`63517c27d08ca859be5ad9c13fd3056e6d8ae885b72e6f1e556c6181757580a8`) | Classifier comparison | team-trained (sprint) | Project-owned | Superseded by the approved e5 + LR primary and TF-IDF word+char LR fallback; not product artifacts |

## History

- 24 Sep 2026 (feasibility sprint): candidates and evaluated models recorded, with revisions and GGUF hashes.
- 24 Sep 2026 (W01-10): product table with every required field; per-file SHA-256 for every product file in `model_manifest.json`. bge-m3 pickle issue (MR-1) found. The Qwen3-4B GGUF moved to evaluation-only per DEC-036.
