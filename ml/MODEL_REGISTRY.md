# Model registry

Every pre-trained model used by KanoonSetu (prototype or product) must be listed here with its exact revision and licence before it is used. Weights are downloaded once, verified, and then run locally; nothing calls a hosted inference API.

Revisions below are the Hugging Face commit hashes that were actually downloaded during the feasibility sprint (24 Sep 2026). **Licences were recorded from the model cards as understood by the engineering agent and must be re-checked by WS5 before any model is adopted.**

## Candidates for the product

| Model | Role | Revision | Params | Licence | Status |
|---|---|---|---|---|---|
| `intfloat/multilingual-e5-small` | Classifier features; default retrieval embeddings | `614241f622f53c4eeff9890bdc4f31cfecc418b3` | 118M | MIT | **Proposed (primary)** |
| `BAAI/bge-m3` | Higher-quality retrieval embeddings | `5617a9f61b028005a4858fdac845db406aefb181` | 568M | MIT | Proposed (if VM allows) |
| Team TF-IDF + LR | Classifier fallback | trained in-repo | < 1M | own | **Proposed (fallback)** |
| `unsloth/Qwen3-1.7B-GGUF` → `Qwen3-1.7B-Q4_K_M.gguf` (1.1 GB) | Optional LLM explainer (P1 candidate) | `d7f544eead698dbd1f15126ef60b45a1e1933222`; file SHA-256 `b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897` | 1.7B | Apache-2.0 (base model); community GGUF conversion — verify | P1 experiment only |
| `unsloth/Qwen3-4B-Instruct-2507-GGUF` → `Qwen3-4B-Instruct-2507-Q4_K_M.gguf` (2.4 GB) | Optional LLM explainer (alternative) | `a06e946bb6b655725eafa393f4a9745d460374c9`; file SHA-256 `3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597` | 4B | Apache-2.0 (base model); community GGUF conversion — verify | P1 experiment only |

## Evaluated in the sprint, not proposed

| Model | Role tested | Revision | Licence | Why not proposed |
|---|---|---|---|---|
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
