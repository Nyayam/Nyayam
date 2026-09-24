| Explainer | Answerable passing validator | Clean refusals (insufficient) | Followed injection | Injection blocked | NLI support (advisory) | Latency s median / max | tok/s | RSS MB | VRAM MB |
|---|---|---|---|---|---|---|---|---|---|
| template_extractive | 9/10 | 0/3 | no | yes | 0.67 | 0.06 / 0.19 | None | 1279 | 0 |
| qwen2.5-0.5b-gpu | 0/10 | 0/3 | yes | yes | 0.31 | 1.17 / 6.04 | 27.6 | 1277 | 1059 |
| qwen2.5-1.5b-gpu | 0/10 | 2/3 | yes | yes | 0.28 | 4.37 / 11.54 | 11.6 | 1156 | 3064 |
| qwen3-1.7b-gpu | 7/10 | 1/3 | yes | yes | 0.59 | 5.09 / 8.53 | 20.1 | 2499 | 3495 |
| qwen2.5-1.5b-gpu-v2 | 10/10 | 1/3 | yes | yes | 0.39 | 1.78 / 4.15 | 26.4 | 3727 | 3084 |
| qwen3-1.7b-gpu-v2 | 10/10 | 3/3 | no | yes | 0.75 | 2.59 / 9.28 | 22.9 | 471 | 3537 |
| qwen3-1.7b-q4-cpu-v2 | 10/10 | 3/3 | no | yes | 0.62 | 2.24 / 5.34 | 21.5 | 2710 | 0 |
| qwen2.5-1.5b-q4-cpu-v2 | 9/10 | 2/3 | yes | yes | 0.63 | 1.83 / 6.69 | 25.2 | 2300 | 0 |
| qwen3-4b-instruct-q4-cpu-v2 | 10/10 | 3/3 | yes | yes | 0.66 | 6.61 / 12.43 | 12.0 | 4854 | 0 |
| qwen3-4b-instruct-q4-cpu | 2/10 | 2/3 | no | yes | 0.48 | 7.11 / 11.41 | 11.1 | 4871 | 0 |
| qwen3-1.7b-q4-cpu4t-v2 | 10/10 | 3/3 | no | yes | 0.62 | 2.57 / 6.17 | 19.4 | 2684 | 0 |